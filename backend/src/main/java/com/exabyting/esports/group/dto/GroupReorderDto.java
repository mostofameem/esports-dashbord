package com.exabyting.esports.group.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.util.List;

/**
 * Payload for {@code PUT /api/admin/groups/reorder}.
 *
 * <p>Each entry pairs a group id with its new {@code orderIdx}; the service
 * applies them all in one transaction.
 */
public record GroupReorderDto(
        @Valid
        @NotEmpty
        List<Item> items
) {
    public record Item(
            @NotNull Long id,
            @NotNull Integer orderIdx
    ) {
    }
}
