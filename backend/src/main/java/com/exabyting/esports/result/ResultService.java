package com.exabyting.esports.result;

import com.exabyting.esports.common.NotFoundException;
import com.exabyting.esports.goal.GoalService;
import com.exabyting.esports.goal.dto.GoalDto;
import com.exabyting.esports.goal.dto.GoalInputDto;
import com.exabyting.esports.knockout.KnockoutService;
import com.exabyting.esports.match.Match;
import com.exabyting.esports.match.MatchDtoMapper;
import com.exabyting.esports.match.MatchRepository;
import com.exabyting.esports.match.MatchStatus;
import com.exabyting.esports.match.Stage;
import com.exabyting.esports.match.dto.MatchDetailDto;
import com.exabyting.esports.result.dto.ResultDto;
import com.exabyting.esports.standings.StandingsService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Objects;

/**
 * Result submission — the most consequential write path in the app.
 *
 * <p>One transaction per submission. Steps (per the plan):
 *
 * <ol>
 *   <li>Load match, assert status is {@code UPCOMING} or {@code LIVE}</li>
 *   <li>Validate scorers ⊆ {playerA, playerB}; goal sums match scores; no draw in knockout</li>
 *   <li>Persist {@code COMPLETED} + winner</li>
 *   <li>Replace goals via {@link GoalService#recordForMatch}</li>
 *   <li>{@link StandingsService#recomputeAll()} for cached standings</li>
 *   <li>If knockout → {@link KnockoutService#onMatchCompleted}</li>
 * </ol>
 *
 * <p>{@link #clearResult(Long)} reverses the flow: delete goals, reset match to
 * {@code UPCOMING}, recompute standings. It does <em>not</em> reverse knockout
 * advancement — once the bracket has moved on, the match's slot is locked.
 */
@Service
public class ResultService {

    private static final String RESOURCE = "Match";

    private final MatchRepository matchRepository;
    private final GoalService goalService;
    private final StandingsService standingsService;
    private final KnockoutService knockoutService;
    private final MatchDtoMapper matchDtoMapper;

    public ResultService(
            MatchRepository matchRepository,
            GoalService goalService,
            StandingsService standingsService,
            KnockoutService knockoutService,
            MatchDtoMapper matchDtoMapper
    ) {
        this.matchRepository = matchRepository;
        this.goalService = goalService;
        this.standingsService = standingsService;
        this.knockoutService = knockoutService;
        this.matchDtoMapper = matchDtoMapper;
    }

    /** First-time result submission for {@code matchId}. */
    @Transactional
    public MatchDetailDto submitResult(Long matchId, ResultDto dto) {
        Match match = requireMatch(matchId);
        if (match.getStatus() != MatchStatus.UPCOMING
                && match.getStatus() != MatchStatus.LIVE) {
            throw new IllegalStateException(
                    "Match " + matchId + " is " + match.getStatus()
                            + " — only UPCOMING/LIVE accept a result");
        }
        validate(match, dto);
        applyResult(match, dto);
        return toDetailDto(match);
    }

    /**
     * Edit a previously-submitted result. Permitted on COMPLETED matches only;
     * re-runs standings recompute and (for knockout) re-propagates downstream.
     */
    @Transactional
    public MatchDetailDto editResult(Long matchId, ResultDto dto) {
        Match match = requireMatch(matchId);
        if (match.getStatus() != MatchStatus.COMPLETED) {
            throw new IllegalStateException(
                    "Match " + matchId + " is " + match.getStatus()
                            + " — only COMPLETED can be edited");
        }
        validate(match, dto);
        applyResult(match, dto);
        return toDetailDto(match);
    }

    /**
     * Revert to UPCOMING and clear goals. Standings are recomputed; knockout
     * downstream matches are NOT rolled back (the bracket has already advanced).
     */
    @Transactional
    public void clearResult(Long matchId) {
        Match match = requireMatch(matchId);
        if (match.getStatus() != MatchStatus.COMPLETED) {
            throw new IllegalStateException(
                    "Match " + matchId + " is " + match.getStatus()
                            + " — only COMPLETED can be cleared");
        }
        goalService.recordForMatch(matchId, List.of());
        match.setScoreA(null);
        match.setScoreB(null);
        match.setWinnerId(null);
        match.setMotmPlayerId(null);
        match.setNotes(null);
        match.setYellowA(0);
        match.setYellowB(0);
        match.setRedA(0);
        match.setRedB(0);
        match.setStatus(MatchStatus.UPCOMING);
        matchRepository.save(match);
        standingsService.recomputeAll();
    }

    // ---- helpers -----------------------------------------------------------

    private Match requireMatch(Long id) {
        return matchRepository.findById(id)
                .orElseThrow(() -> new NotFoundException(RESOURCE, id));
    }

    private void validate(Match match, ResultDto dto) {
        Long aId = match.getPlayerAId();
        Long bId = match.getPlayerBId();
        int sa = dto.scoreA();
        int sb = dto.scoreB();
        if (sa < 0 || sb < 0) {
            throw new IllegalArgumentException("Scores must be non-negative");
        }
        validateCards(dto.yellowA(), dto.yellowB(), dto.redA(), dto.redB());

        // Goal tallies must match the scoreline.
        int goalsForA = 0;
        int goalsForB = 0;
        if (dto.goals() != null) {
            for (GoalInputDto g : dto.goals()) {
                if (g.playerId() == null) {
                    throw new IllegalArgumentException("goal.playerId is required");
                }
                if (!Objects.equals(g.playerId(), aId) && !Objects.equals(g.playerId(), bId)) {
                    throw new IllegalArgumentException(
                            "Scorer " + g.playerId() + " is not a participant of match "
                                    + match.getId());
                }
                if (g.ownGoal()) {
                    // Own goal counts toward the other player's tally.
                    if (Objects.equals(g.playerId(), aId)) {
                        goalsForB++;
                    } else {
                        goalsForA++;
                    }
                } else {
                    if (Objects.equals(g.playerId(), aId)) {
                        goalsForA++;
                    } else {
                        goalsForB++;
                    }
                }
            }
        }
        if (goalsForA != sa || goalsForB != sb) {
            throw new IllegalArgumentException(
                    "Goal tallies (" + goalsForA + "/" + goalsForB
                            + ") do not match scores (" + sa + "/" + sb + ")");
        }

        // MOTM must be one of the two players, when set.
        if (dto.motmPlayerId() != null
                && !Objects.equals(dto.motmPlayerId(), aId)
                && !Objects.equals(dto.motmPlayerId(), bId)) {
            throw new IllegalArgumentException(
                    "MOTM " + dto.motmPlayerId() + " is not a participant of match "
                            + match.getId());
        }

        boolean draw = sa == sb;
        if (draw && match.getStage() != Stage.GROUP) {
            throw new IllegalArgumentException(
                    "Draws are not allowed in " + match.getStage() + " matches");
        }
        // Winner resolution: explicit beats inferred; inferred only for non-draw.
        Long resolvedWinner = dto.winnerId();
        if (resolvedWinner == null && !draw) {
            resolvedWinner = sa > sb ? aId : bId;
        }
        if (resolvedWinner != null
                && !Objects.equals(resolvedWinner, aId)
                && !Objects.equals(resolvedWinner, bId)) {
            throw new IllegalArgumentException(
                    "winnerId " + resolvedWinner + " is not a participant of match "
                            + match.getId());
        }
        if (resolvedWinner != null && draw) {
            throw new IllegalArgumentException("Cannot specify a winner on a draw");
        }
        if (!draw && resolvedWinner == null) {
            // Should be unreachable, but keep the invariant explicit.
            throw new IllegalArgumentException("Non-draw result requires a winner");
        }
    }

    private void applyResult(Match match, ResultDto dto) {
        int sa = dto.scoreA();
        int sb = dto.scoreB();
        boolean draw = sa == sb;
        Long aId = match.getPlayerAId();
        Long bId = match.getPlayerBId();
        Long winner = dto.winnerId();
        if (winner == null && !draw) {
            winner = sa > sb ? aId : bId;
        }

        match.setScoreA(sa);
        match.setScoreB(sb);
        match.setWinnerId(winner);
        match.setMotmPlayerId(dto.motmPlayerId());
        if (dto.notes() != null) {
            match.setNotes(dto.notes());
        }
        match.setYellowA(cardOrZero(dto.yellowA()));
        match.setYellowB(cardOrZero(dto.yellowB()));
        match.setRedA(cardOrZero(dto.redA()));
        match.setRedB(cardOrZero(dto.redB()));
        match.setStatus(MatchStatus.COMPLETED);
        matchRepository.save(match);

        // Persist goals (GoalService handles delete-then-insert).
        goalService.recordForMatch(match.getId(), dto.goals() == null ? List.of() : dto.goals());

        // Cached standings on Player are stale — recompute.
        standingsService.recomputeAll();

        // Knockout bracket advancement only fires for knockout matches.
        if (match.getStage() != Stage.GROUP) {
            knockoutService.onMatchCompleted(match.getId());
        }
    }

    private MatchDetailDto toDetailDto(Match m) {
        return matchDtoMapper.toDetailDto(m);
    }

    private static int cardOrZero(Integer v) {
        return v == null || v < 0 ? 0 : v;
    }

    private static void validateCards(Integer ya, Integer yb, Integer ra, Integer rb) {
        if (ya != null && ya < 0
                || yb != null && yb < 0
                || ra != null && ra < 0
                || rb != null && rb < 0) {
            throw new IllegalArgumentException("Card counts must be non-negative");
        }
    }
}
