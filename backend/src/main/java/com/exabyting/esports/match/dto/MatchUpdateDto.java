package com.exabyting.esports.match.dto;

import java.time.Instant;

/**
 * Payload for {@code PUT /api/admin/matches/{id}}.
 *
 * <p>All fields optional; only applies if the match is still UPCOMING.
 */
public record MatchUpdateDto(
        Instant scheduledAt,
        Integer week,
        Integer day
) {
}
