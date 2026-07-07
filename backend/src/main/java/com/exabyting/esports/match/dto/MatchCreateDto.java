package com.exabyting.esports.match.dto;

import com.exabyting.esports.match.Stage;
import jakarta.validation.constraints.NotNull;

import java.time.Instant;

/**
 * Payload for {@code POST /api/admin/matches}.
 *
 * <p>When {@link Stage#GROUP}, {@code groupId} must be non-null. The two
 * player IDs must be distinct.
 */
public record MatchCreateDto(
        @NotNull Stage stage,
        Long groupId,
        @NotNull Long playerAId,
        @NotNull Long playerBId,
        Instant scheduledAt,
        Integer week,
        Integer day
) {
}
