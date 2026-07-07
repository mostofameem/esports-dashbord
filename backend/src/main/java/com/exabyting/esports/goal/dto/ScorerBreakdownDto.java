package com.exabyting.esports.goal.dto;

import java.util.List;

/**
 * Per-player scorer breakdown returned by {@code GET /api/public/scorers/{playerId}/breakdown}.
 *
 * @param player   summary stats for the player
 * @param goals    every goal scored by the player (newest first)
 */
public record ScorerBreakdownDto(
        ScorerDto player,
        List<GoalDto> goals
) {
}
