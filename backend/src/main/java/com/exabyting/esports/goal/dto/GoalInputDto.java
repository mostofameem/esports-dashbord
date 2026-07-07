package com.exabyting.esports.goal.dto;

import jakarta.validation.constraints.NotNull;

/**
 * Goal as submitted via the result-entry payload (task 2.4).
 *
 * <p>{@code playerId} must be one of the two players in the parent match (validated by
 * {@code ResultService}); {@code minute} may be null when not recorded.
 */
public record GoalInputDto(
        @NotNull Long playerId,
        Integer minute,
        boolean ownGoal
) {
}
