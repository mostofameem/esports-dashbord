package com.exabyting.esports.goal.dto;

/**
 * Goal as surfaced in match detail and scorer breakdowns.
 *
 * @param id         primary key
 * @param matchId    parent match
 * @param playerId   player who scored (or own-goal scorer)
 * @param playerName denormalized for display
 * @param minute     game-time minute (nullable)
 * @param ownGoal    whether it was an own goal
 */
public record GoalDto(
        Long id,
        Long matchId,
        Long playerId,
        String playerName,
        Integer minute,
        boolean ownGoal
) {
}
