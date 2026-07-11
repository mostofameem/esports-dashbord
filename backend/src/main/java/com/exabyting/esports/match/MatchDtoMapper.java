package com.exabyting.esports.match;

import com.exabyting.esports.goal.GoalService;
import com.exabyting.esports.goal.dto.GoalDto;
import com.exabyting.esports.match.dto.GoalSummaryDto;
import com.exabyting.esports.match.dto.MatchDetailDto;
import com.exabyting.esports.match.dto.MatchDto;
import com.exabyting.esports.player.Player;
import com.exabyting.esports.player.PlayerRepository;
import com.exabyting.esports.player.PlayerMapper;
import com.exabyting.esports.player.dto.PlayerDto;
import org.springframework.stereotype.Component;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Assembles {@link MatchDto} / {@link MatchDetailDto} from a {@link Match} entity,
 * denormalizing player names, avatars, and MOTM via batched lookups.
 *
 * <p>Centralizes the player-name join so callers across match, fixture, result,
 * and dashboard paths see a consistent shape (and we avoid N+1 queries per row).
 */
@Component
public class MatchDtoMapper {

    private final PlayerRepository playerRepository;
    private final PlayerMapper playerMapper;
    private final GoalService goalService;

    public MatchDtoMapper(
            PlayerRepository playerRepository,
            PlayerMapper playerMapper,
            GoalService goalService
    ) {
        this.playerRepository = playerRepository;
        this.playerMapper = playerMapper;
        this.goalService = goalService;
    }

    public MatchDto toListDto(Match m) {
        Map<Long, Player> players = lookup(m.getPlayerAId(), m.getPlayerBId());
        return new MatchDto(
                m.getId(),
                m.getStage(),
                m.getGroupId(),
                m.getPlayerAId(),
                m.getPlayerBId(),
                nameOf(players, m.getPlayerAId()),
                nameOf(players, m.getPlayerBId()),
                avatarOf(players, m.getPlayerAId()),
                avatarOf(players, m.getPlayerBId()),
                m.getScoreA(),
                m.getScoreB(),
                m.getWinnerId(),
                m.getStatus(),
                m.getScheduledAt(),
                m.getWeek(),
                m.getDay(),
                m.getDisplayOrder(),
                m.getYellowA(),
                m.getYellowB(),
                m.getRedA(),
                m.getRedB()
        );
    }

    public List<MatchDto> toListDto(List<Match> matches) {
        return matches.stream().map(this::toListDto).toList();
    }

    public MatchDetailDto toDetailDto(Match m) {
        Map<Long, Player> players = lookup(
                m.getPlayerAId(), m.getPlayerBId(), m.getMotmPlayerId());
        Player motm = m.getMotmPlayerId() == null ? null : players.get(m.getMotmPlayerId());
        List<GoalDto> goals = goalService.findByMatch(m.getId());
        List<GoalSummaryDto> goalSummaries = goals.stream()
                .map(g -> new GoalSummaryDto(
                        g.playerId(), g.playerName(), g.minute(), g.ownGoal()))
                .toList();
        return new MatchDetailDto(
                m.getId(),
                m.getStage(),
                m.getGroupId(),
                m.getPlayerAId(),
                m.getPlayerBId(),
                nameOf(players, m.getPlayerAId()),
                nameOf(players, m.getPlayerBId()),
                avatarOf(players, m.getPlayerAId()),
                avatarOf(players, m.getPlayerBId()),
                m.getScoreA(),
                m.getScoreB(),
                m.getWinnerId(),
                m.getStatus(),
                m.getScheduledAt(),
                m.getWeek(),
                m.getDay(),
                m.getMotmPlayerId(),
                motm == null ? null : playerMapper.toDto(motm),
                m.getNotes(),
                goalSummaries,
                m.getDisplayOrder(),
                m.getYellowA(),
                m.getYellowB(),
                m.getRedA(),
                m.getRedB()
        );
    }

    private Map<Long, Player> lookup(Long... ids) {
        List<Long> present = java.util.Arrays.stream(ids)
                .filter(java.util.Objects::nonNull)
                .distinct()
                .toList();
        if (present.isEmpty()) {
            return new HashMap<>();
        }
        Map<Long, Player> byId = new HashMap<>();
        for (Player p : playerRepository.findAllById(present)) {
            byId.put(p.getId(), p);
        }
        return byId;
    }

    private String nameOf(Map<Long, Player> players, Long id) {
        return id == null ? null : players.containsKey(id) ? players.get(id).getName() : null;
    }

    private String avatarOf(Map<Long, Player> players, Long id) {
        return id == null ? null : players.containsKey(id) ? players.get(id).getAvatarUrl() : null;
    }
}
