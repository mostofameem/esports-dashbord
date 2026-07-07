package com.exabyting.esports.player.dto;

/**
 * Lightweight match summary used inside {@link PlayerStatsDto}. Oriented to
 * one player's perspective: {@code scoreFor} is that player's score,
 * {@code scoreAgainst} is the opponent's.
 */
public record MatchSummaryDto(
        Long matchId,
        String stage,
        String status,
        Long opponentId,
        String opponentName,
        String opponentAvatarUrl,
        Integer scoreFor,
        Integer scoreAgainst,
        String result
) {
}
