package com.exabyting.esports.group.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Payload for {@code POST /api/admin/groups}.
 */
public record GroupCreateDto(
        @NotBlank
        @Size(max = 50)
        String name,

        @NotNull
        Long tournamentId
) {
}
