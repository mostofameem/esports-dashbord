package com.exabyting.esports.player.dto;

import java.util.List;

/**
 * Aggregated player profile statistics returned by
 * {@code GET /api/public/players/{id}/stats}.
 *
 * <p>Minimal shape for now — richer fields (goal distribution, win rate, …)
 * will be added once the Match/Goal modules land (tasks 1.5 / 1.6 / 2.5).
 *
 * @param recentMatches    recent match summaries (last 5); empty until Match module lands
 * @param performanceChart cumulative-points-per-match series as {@code [matchIndex, points]};
 *                         empty until Match module lands
 */
public record PlayerStatsDto(
        List<MatchSummaryDto> recentMatches,
        List<int[]> performanceChart
) {
}
