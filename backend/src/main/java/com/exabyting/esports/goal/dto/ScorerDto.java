package com.exabyting.esports.goal.dto;

/**
 * One row in the top-scorers leaderboard.
 *
 * @param playerId  scoring player
 * @param name      player display name
 * @param avatarUrl player avatar (may be null)
 * @param goals     total non-own-goal goals scored
 * @param matches   distinct matches in which the player scored
 * @param average   goals / matches (rounded to 2 dp)
 * @param hatTricks matches in which the player scored 3+ goals
 */
public record ScorerDto(
        Long playerId,
        String name,
        String avatarUrl,
        int goals,
        int matches,
        double average,
        int hatTricks
) {
}
