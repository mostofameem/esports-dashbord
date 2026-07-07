package com.exabyting.esports.group.dto;

import jakarta.validation.constraints.NotNull;

/**
 * Payload for "move player to a different group" admin endpoints
 * (used by future workflows — declared now so the API surface is stable).
 */
public record MovePlayerDto(
        @NotNull Long playerId,
        @NotNull Long groupId
) {
}
