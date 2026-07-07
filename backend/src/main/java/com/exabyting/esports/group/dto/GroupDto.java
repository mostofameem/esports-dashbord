package com.exabyting.esports.group.dto;

/**
 * Public/admin view of a group.
 *
 * @param id           primary key
 * @param name         display name (e.g. "A", "B")
 * @param tournamentId owning tournament
 * @param orderIdx     display order
 */
public record GroupDto(
        Long id,
        String name,
        Long tournamentId,
        int orderIdx
) {
}
