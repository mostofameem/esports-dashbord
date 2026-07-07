package com.exabyting.esports.group.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Payload for {@code PUT /api/admin/groups/{id}}.
 */
public record GroupUpdateDto(
        @NotBlank
        @Size(max = 50)
        String name
) {
}
