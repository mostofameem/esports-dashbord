package com.exabyting.esports.tournament.dto;

import jakarta.validation.constraints.NotBlank;

/**
 * Payload for {@code POST /api/admin/tournament/reset}. Requires the literal
 * string {@code "RESET"} to confirm the destructive operation.
 */
public record ResetDto(@NotBlank String confirm) {
}
