package com.exabyting.esports.player.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Payload for {@code POST /api/admin/players}.
 *
 * @param name       required display name (1–100 chars)
 * @param avatarUrl  optional avatar URL
 * @param groupId    optional group assignment (player may be unassigned at creation)
 */
public record PlayerCreateDto(
        @NotBlank
        @Size(max = 100)
        String name,

        @Size(max = 500)
        String avatarUrl,

        Long groupId
) {
}
