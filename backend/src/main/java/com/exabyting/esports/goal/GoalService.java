package com.exabyting.esports.goal;

import com.exabyting.esports.common.NotFoundException;
import com.exabyting.esports.goal.dto.GoalDto;
import com.exabyting.esports.goal.dto.GoalInputDto;
import com.exabyting.esports.goal.dto.ScorerBreakdownDto;
import com.exabyting.esports.goal.dto.ScorerDto;
import com.exabyting.esports.match.Match;
import com.exabyting.esports.match.MatchRepository;
import com.exabyting.esports.player.Player;
import com.exabyting.esports.player.PlayerRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Business logic for {@link Goal} resources.
 *
 * <p>Goals are normally written via {@link #recordForMatch(Long, List)} from
 * {@code ResultService} (task 2.4) inside one transaction; read paths here feed
 * match detail and the top-scorer leaderboard.
 */
@Service
public class GoalService {

    private static final String RESOURCE = "Player";

    private final GoalRepository repository;
    private final PlayerRepository playerRepository;
    private final MatchRepository matchRepository;

    public GoalService(
            GoalRepository repository,
            PlayerRepository playerRepository,
            MatchRepository matchRepository
    ) {
        this.repository = repository;
        this.playerRepository = playerRepository;
        this.matchRepository = matchRepository;
    }

    /**
     * Replace the goal set for {@code matchId}. Existing rows are deleted, then the
     * incoming list is persisted in submission order. Caller is expected to have
     * already validated that each {@code playerId} is one of the match's two
     * participants.
     */
    @Transactional
    public List<GoalDto> recordForMatch(Long matchId, List<GoalInputDto> goals) {
        repository.deleteByMatchId(matchId);
        if (goals == null || goals.isEmpty()) {
            return List.of();
        }
        Map<Long, String> nameCache = new HashMap<>();
        return goals.stream()
                .map(input -> {
                    Goal entity = new Goal(matchId, input.playerId(), input.minute(), input.ownGoal());
                    Goal saved = repository.save(entity);
                    String name = nameCache.computeIfAbsent(input.playerId(), this::lookupName);
                    return toDto(saved, name);
                })
                .toList();
    }

    /** All goals in a match, ordered by minute. */
    @Transactional(readOnly = true)
    public List<GoalDto> findByMatch(Long matchId) {
        Map<Long, String> names = playerNameLookupForMatch(matchId);
        return repository.findByMatchIdOrderByMinuteAsc(matchId).stream()
                .map(g -> toDto(g, names.get(g.getPlayerId())))
                .toList();
    }

    /**
     * Top-scorer leaderboard: players with the most non-own-goal goals.
     *
     * <p>{@code matches} uses the cached {@code Player.played} column (kept fresh
     * by StandingsService); when {@code played} is 0 (e.g. before the standings
     * recompute has run), the per-player matches count is derived from distinct
     * scoring matches instead.
     */
    @Transactional(readOnly = true)
    public List<ScorerDto> topScorers(int limit) {
        int safeLimit = Math.max(1, limit);
        List<GoalRepository.ScorerProjection> rows =
                repository.findTopScorers(PageRequest.of(0, safeLimit));
        return rows.stream()
                .map(this::toScorerDto)
                .toList();
    }

    /**
     * Per-player breakdown: leaderboard row + every goal scored by the player.
     *
     * @throws NotFoundException if no player with {@code playerId} exists
     */
    @Transactional(readOnly = true)
    public ScorerBreakdownDto breakdown(Long playerId) {
        Player player = playerRepository.findById(playerId)
                .orElseThrow(() -> new NotFoundException(RESOURCE, playerId));
        long goals = repository.countGoalsByPlayer(playerId);
        int matches = matchesFor(playerId, player.getPlayed());
        long hatTricks = repository.countHatTricksByPlayer(playerId);
        double average = matches > 0 ? Math.round(((double) goals / matches) * 100.0) / 100.0 : 0.0;
        ScorerDto summary = new ScorerDto(
                player.getId(),
                player.getName(),
                player.getAvatarUrl(),
                (int) goals,
                matches,
                average,
                (int) hatTricks
        );
        List<GoalDto> goalsList = repository.findScoredByPlayer(playerId).stream()
                .map(g -> toDto(g, player.getName()))
                .toList();
        return new ScorerBreakdownDto(summary, goalsList);
    }

    // ---- helpers ------------------------------------------------------------

    private GoalDto toDto(Goal goal, String playerName) {
        return new GoalDto(
                goal.getId(),
                goal.getMatchId(),
                goal.getPlayerId(),
                playerName,
                goal.getMinute(),
                goal.isOwnGoal()
        );
    }

    private ScorerDto toScorerDto(GoalRepository.ScorerProjection row) {
        Long playerId = row.getPlayerId();
        Player player = playerRepository.findById(playerId)
                .orElseThrow(() -> new NotFoundException(RESOURCE, playerId));
        long goals = row.getGoalCount();
        int matches = matchesFor(playerId, player.getPlayed());
        long hatTricks = repository.countHatTricksByPlayer(playerId);
        double average = matches > 0 ? Math.round(((double) goals / matches) * 100.0) / 100.0 : 0.0;
        return new ScorerDto(
                playerId,
                player.getName(),
                player.getAvatarUrl(),
                (int) goals,
                matches,
                average,
                (int) hatTricks
        );
    }

    /** Prefer cached standings {@code played} (always authoritative post-standings-recompute); fall back to distinct scoring matches. */
    private int matchesFor(Long playerId, int cachedPlayed) {
        if (cachedPlayed > 0) {
            return cachedPlayed;
        }
        return (int) repository.countDistinctMatchesByPlayer(playerId);
    }

    private String lookupName(Long playerId) {
        return playerRepository.findById(playerId)
                .map(Player::getName)
                .orElse(null);
    }

    private Map<Long, String> playerNameLookupForMatch(Long matchId) {
        Map<Long, String> names = new HashMap<>();
        matchRepository.findById(matchId).ifPresent(m -> {
            putName(names, m.getPlayerAId());
            putName(names, m.getPlayerBId());
        });
        return names;
    }

    private void putName(Map<Long, String> names, Long playerId) {
        if (playerId == null) {
            return;
        }
        playerRepository.findById(playerId)
                .ifPresent(p -> names.put(playerId, p.getName()));
    }
}
