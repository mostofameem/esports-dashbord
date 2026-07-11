package com.exabyting.esports.match.dto;

import com.exabyting.esports.match.MatchStatus;
import com.exabyting.esports.match.Stage;

import java.time.Instant;

/**
 * Basic match view returned by list endpoints.
 *
 * <p>Player names + avatars are denormalized for display so list consumers
 * (fixtures, dashboard spotlight) don't have to N+1 the player table.
 */
public record MatchDto(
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
        int displayOrder,
        int yellowA,
        int yellowB,
        int redA,
        int redB
) {
}
