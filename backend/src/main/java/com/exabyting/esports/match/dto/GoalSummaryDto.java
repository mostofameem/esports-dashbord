package com.exabyting.esports.match.dto;

/**
 * Lightweight goal summary used inside {@link MatchDetailDto}.
 *
 * <p>Shape is provisional — filled in when the Goal module (task 1.6) lands.
 *
 * @param playerId  FK to player who scored
 * @param playerName denormalized for display
 * @param minute    minute of the goal (game time, not real time)
 * @param ownGoal   whether it was an own goal
 */
public record GoalSummaryDto(
        Long playerId,
        String playerName,
        Integer minute,
        boolean ownGoal
) {
}
