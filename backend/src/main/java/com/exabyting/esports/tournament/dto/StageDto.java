package com.exabyting.esports.tournament.dto;

import com.exabyting.esports.tournament.Stage;
import jakarta.validation.constraints.NotNull;

/**
 * Payload for {@code POST /api/admin/tournament/advance}.
 */
public record StageDto(@NotNull Stage stage) {
}
