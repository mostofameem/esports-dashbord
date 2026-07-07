package com.exabyting.esports.tournament.dto;

import jakarta.validation.constraints.NotNull;

/**
 * Payload for {@code POST /api/admin/tournament/complete}.
 */
public record CompleteDto(@NotNull Long championPlayerId) {
}
