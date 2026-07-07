package com.exabyting.esports.player.dto;

/**
 * Lightweight match summary used inside {@link PlayerStatsDto}.
 *
 * <p>Shape is provisional — fields will be filled in once the Match module
 * (task 1.5) is available. Defined now so {@link PlayerStatsDto} compiles.
 */
public record MatchSummaryDto(
        Long matchId,
        String stage,
        String status,
        Long opponentId,
        String opponentName,
        Integer scoreFor,
        Integer scoreAgainst,
        String result
) {
}
