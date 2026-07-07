package com.exabyting.esports.tournament.dto;

import jakarta.validation.constraints.Size;

/**
 * Payload for {@code PUT /api/admin/tournament}.
 */
public record TournamentUpdateDto(
        @Size(max = 255)
        String name
) {
}
