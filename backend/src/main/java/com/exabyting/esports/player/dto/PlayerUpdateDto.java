package com.exabyting.esports.player.dto;

import jakarta.validation.constraints.Size;

/**
 * Partial update payload for {@code PUT /api/admin/players/{id}}.
 *
 * <p>All fields are optional; only non-null fields are applied. Cached standings
 * columns ({@code played}, {@code points}, …) are intentionally excluded — those
 * are recomputed by {@code StandingsService}.
 *
 * @param name       new display name
 * @param avatarUrl  new avatar URL
 * @param groupId    new group assignment ({@code null} here means "not changing";
 *                   use {@link #clearGroup()} via service to unassign)
 */
public record PlayerUpdateDto(
        @Size(max = 100)
        String name,

        @Size(max = 500)
        String avatarUrl,

        Long groupId
) {
}
