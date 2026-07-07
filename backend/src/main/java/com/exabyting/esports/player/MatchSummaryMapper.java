package com.exabyting.esports.player;

import com.exabyting.esports.match.Match;
import com.exabyting.esports.match.MatchStatus;
import com.exabyting.esports.player.dto.MatchSummaryDto;
import org.springframework.stereotype.Component;

/**
 * Maps a {@link Match} entity into a {@link MatchSummaryDto} from the
 * perspective of one of its players. Lives in the player package because the
 * summary is consumed by player-facing endpoints (recent matches, profile
 * stats). Defined here rather than as a MapStruct mapper because the mapping
 * depends on which player the summary is "for".
 *
 * <p>Per-match opponent name + avatar lookup is N+1 over the recent-matches
 * list (last 5). Acceptable at the current scale; revisit with a batch
 * {@code findAllById} if the list size grows.
 */
@Component
public class MatchSummaryMapper {

    private final PlayerRepository playerRepository;

    public MatchSummaryMapper(PlayerRepository playerRepository) {
        this.playerRepository = playerRepository;
    }

    /**
     * Build a summary of {@code match} from the perspective of {@code playerId}.
     *
     * @param match    the completed match
     * @param playerId the player whose perspective to use (must be A or B)
     * @return summary with score-for/score-against oriented to that player,
     *         with opponent name + avatar populated
     */
    public MatchSummaryDto toSummary(Match match, Long playerId) {
        boolean isA = playerId.equals(match.getPlayerAId());
        Long opponentId = isA ? match.getPlayerBId() : match.getPlayerAId();
        Integer scoreFor = isA ? match.getScoreA() : match.getScoreB();
        Integer scoreAgainst = isA ? match.getScoreB() : match.getScoreA();
        String result = classify(match, scoreFor, scoreAgainst);

        Player opponent = opponentId == null
                ? null
                : playerRepository.findById(opponentId).orElse(null);
        String opponentName = opponent != null ? opponent.getName() : null;
        String opponentAvatarUrl = opponent != null ? opponent.getAvatarUrl() : null;

        return new MatchSummaryDto(
                match.getId(),
                match.getStage().name(),
                match.getStatus().name(),
                opponentId,
                opponentName,
                opponentAvatarUrl,
                scoreFor,
                scoreAgainst,
                result
        );
    }

    private String classify(Match match, Integer scoreFor, Integer scoreAgainst) {
        if (match.getStatus() != MatchStatus.COMPLETED) {
            return match.getStatus().name();
        }
        if (scoreFor == null || scoreAgainst == null) {
            return "PENDING";
        }
        if (scoreFor > scoreAgainst) {
            return "WIN";
        }
        if (scoreFor < scoreAgainst) {
            return "LOSS";
        }
        return "DRAW";
    }
}
