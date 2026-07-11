package com.exabyting.esports.match.dto;

import com.exabyting.esports.match.MatchStatus;
import com.exabyting.esports.match.Stage;
import com.exabyting.esports.player.dto.PlayerDto;

import java.time.Instant;
import java.util.List;

/**
 * Detailed match view returned by {@code GET /api/public/matches/{id}}.
 * Includes denormalized player names/avatars, goals, and man-of-the-match.
 */
public record MatchDetailDto(
        Long id,
        Stage stage,
        Long groupId,
        Long playerAId,
        Long playerBId,
        String playerAName,
        String playerBName,
        String playerAAvatarUrl,
        String playerBAvatarUrl,
        Integer scoreA,
        Integer scoreB,
        Long winnerId,
        MatchStatus status,
        Instant scheduledAt,
        Integer week,
        Integer day,
        Long motmPlayerId,
        PlayerDto motm,
        String notes,
        List<GoalSummaryDto> goals,
        int displayOrder,
        int yellowA,
        int yellowB,
        int redA,
        int redB
) {
}
