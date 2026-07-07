package com.exabyting.esports.player;

import com.exabyting.esports.common.NotFoundException;
import com.exabyting.esports.player.dto.PlayerCreateDto;
import com.exabyting.esports.player.dto.PlayerDto;
import com.exabyting.esports.player.dto.PlayerUpdateDto;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;
import java.util.Objects;

/**
 * Business logic for {@link Player} resources.
 *
 * <p>Cached standings columns ({@code played, points, rank, status, …}) are never
 * mutated here — those are owned by {@code StandingsService.recomputeAll()}.
 * This service is restricted to lifecycle (create/update/delete), grouping, and
 * avatar mutations.
 */
@Service
public class PlayerService {

    private static final String RESOURCE = "Player";

    private final PlayerRepository repository;
    private final PlayerMapper mapper;

    public PlayerService(PlayerRepository repository, PlayerMapper mapper) {
        this.repository = repository;
        this.mapper = mapper;
    }

    /**
     * All players, ordered by {@code groupId} (nulls last) then {@code rank}
     * (nulls last). Suitable for the public players list page.
     */
    @Transactional(readOnly = true)
    public List<PlayerDto> list() {
        return repository.findAll().stream()
                .sorted(Comparator
                        .comparing(Player::getGroupId, Comparator.nullsLast(Comparator.naturalOrder()))
                        .thenComparing(Player::getRank, Comparator.nullsLast(Comparator.naturalOrder())))
                .map(mapper::toDto)
                .toList();
    }

    /** Single player by id, or {@link NotFoundException} if missing. */
    @Transactional(readOnly = true)
    public PlayerDto get(Long id) {
        return mapper.toDto(requirePlayer(id));
    }

    /** Create a new player. Cached standings default to zero / NONE via the entity. */
    @Transactional
    public PlayerDto create(PlayerCreateDto dto) {
        Player entity = mapper.toEntity(dto);
        return mapper.toDto(repository.save(entity));
    }

    /**
     * Partial update — only non-null fields on {@code dto} are applied. Cached
     * standings columns are not exposed here and cannot be edited via this method.
     */
    @Transactional
    public PlayerDto update(Long id, PlayerUpdateDto dto) {
        Player player = requirePlayer(id);
        if (dto.name() != null) {
            player.setName(dto.name());
        }
        if (dto.avatarUrl() != null) {
            player.setAvatarUrl(dto.avatarUrl());
        }
        if (dto.groupId() != null) {
            player.setGroupId(dto.groupId());
        }
        return mapper.toDto(player);
    }

    /**
     * Delete a player.
     *
     * <p>TODO Task 1.5: once {@code MatchRepository} exists, refuse deletion when
     * the player has any {@code COMPLETED} match. For now, just delete.
     */
    @Transactional
    public void delete(Long id) {
        Player player = requirePlayer(id);
        repository.delete(player);
    }

    /** Assign (or reassign) a player to a group. */
    @Transactional
    public PlayerDto assignGroup(Long playerId, Long groupId) {
        Player player = requirePlayer(playerId);
        player.setGroupId(Objects.requireNonNull(groupId, "groupId"));
        return mapper.toDto(player);
    }

    /** Update a player's avatar URL (called by the upload flow in task 1.7). */
    @Transactional
    public PlayerDto updateAvatar(Long playerId, String url) {
        Player player = requirePlayer(playerId);
        player.setAvatarUrl(url);
        return mapper.toDto(player);
    }

    private Player requirePlayer(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new NotFoundException(RESOURCE, id));
    }
}
