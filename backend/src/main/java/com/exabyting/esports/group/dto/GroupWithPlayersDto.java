package com.exabyting.esports.group.dto;

import com.exabyting.esports.player.dto.PlayerDto;

import java.util.List;

/**
 * Group plus its members. Returned by {@code GET /api/public/groups} and
 * {@code GET /api/public/groups/{id}/standings}.
 *
 * <p>Fields are flat (not nested under {@code group}) so the frontend can
 * treat the payload as a {@link GroupDto} with an extra {@code players} list.
 */
public record GroupWithPlayersDto(
        Long id,
        String name,
        Long tournamentId,
        int orderIdx,
        List<PlayerDto> players
) {
}
