package com.exabyting.esports.player.dto;

import java.util.List;

/**
 * Aggregated player profile statistics returned by
 * {@code GET /api/public/players/{id}/stats}.
 *
 * <p>Carries the player's identity (name + avatar) at the top level so callers
 * don't need a separate {@code GET /players/{id}} round-trip just to render
 * a profile header.
 *
 * @param playerId         the player this stats snapshot is for
 * @param playerName       display name
 * @param playerAvatarUrl  avatar URL (null if not set)
 * @param recentMatches    recent match summaries (last 5), each with opponent info
 * @param performanceChart cumulative-points-per-match series as {@code [matchIndex, points]};
 *                         empty until Match module lands
 */
public record PlayerStatsDto(
        Long playerId,
        String playerName,
        String playerAvatarUrl,
        List<MatchSummaryDto> recentMatches,
        List<int[]> performanceChart
) {
}
