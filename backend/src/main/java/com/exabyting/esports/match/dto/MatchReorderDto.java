package com.exabyting.esports.match.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.util.List;

/**
 * Payload for {@code PUT /api/admin/matches/reorder}.
 *
 * <p>Each entry pairs a match id with its new {@code displayOrder}; the service
 * applies them all in one transaction. Any match can be repositioned regardless
 * of status.
 */
public record MatchReorderDto(
        @Valid
        @NotEmpty
        List<Item> items
) {
    public record Item(
            @NotNull Long id,
            @NotNull Integer displayOrder
    ) {
    }
}
