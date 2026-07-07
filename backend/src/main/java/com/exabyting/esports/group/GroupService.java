package com.exabyting.esports.group;

import com.exabyting.esports.common.NotFoundException;
import com.exabyting.esports.group.dto.GroupCreateDto;
import com.exabyting.esports.group.dto.GroupDto;
import com.exabyting.esports.group.dto.GroupReorderDto;
import com.exabyting.esports.group.dto.GroupUpdateDto;
import com.exabyting.esports.group.dto.GroupWithPlayersDto;
import com.exabyting.esports.player.Player;
import com.exabyting.esports.player.PlayerMapper;
import com.exabyting.esports.player.PlayerRepository;
import com.exabyting.esports.player.dto.PlayerDto;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;

/**
 * Business logic for {@link GroupTable} resources.
 *
 * <p>Group membership lives on the {@link Player} side as {@code groupId}; this
 * service composes group + players via {@link PlayerRepository#findByGroupId}.
 * Standings calculation lives in {@code StandingsService} (task 2.1) — here we
 * only sort by cached rank for display.
 */
@Service
public class GroupService {

    private static final String RESOURCE = "Group";

    private final GroupRepository repository;
    private final PlayerRepository playerRepository;
    private final PlayerMapper playerMapper;
    private final GroupMapper groupMapper;

    public GroupService(
            GroupRepository repository,
            PlayerRepository playerRepository,
            PlayerMapper playerMapper,
            GroupMapper groupMapper
    ) {
        this.repository = repository;
        this.playerRepository = playerRepository;
        this.playerMapper = playerMapper;
        this.groupMapper = groupMapper;
    }

    /** All groups ordered by {@code orderIdx}. */
    @Transactional(readOnly = true)
    public List<GroupDto> list() {
        return repository.findAllByOrderByOrderIdxAsc().stream()
                .map(groupMapper::toDto)
                .toList();
    }

    /** All groups with their members, ordered by {@code orderIdx}. */
    @Transactional(readOnly = true)
    public List<GroupWithPlayersDto> listWithPlayers() {
        return repository.findAllByOrderByOrderIdxAsc().stream()
                .map(this::withPlayers)
                .toList();
    }

    /** Single group with members. */
    @Transactional(readOnly = true)
    public GroupWithPlayersDto getWithPlayers(Long id) {
        return withPlayers(requireGroup(id));
    }

    /**
     * Group + members sorted by cached {@code rank} (1, 2, 3… nulls last).
     * Full standings calc is task 2.1; here we only re-sort the cached values.
     */
    @Transactional(readOnly = true)
    public GroupWithPlayersDto standings(Long id) {
        return withPlayers(requireGroup(id));
    }

    /** Create a new group. {@code orderIdx} defaults to the next free slot. */
    @Transactional
    public GroupDto create(GroupCreateDto dto) {
        GroupTable entity = new GroupTable();
        entity.setName(dto.name());
        entity.setTournamentId(dto.tournamentId());
        entity.setOrderIdx(nextOrderIdx(dto.tournamentId()));
        return groupMapper.toDto(repository.save(entity));
    }

    /** Rename a group. */
    @Transactional
    public GroupDto rename(Long id, GroupUpdateDto dto) {
        GroupTable group = requireGroup(id);
        group.setName(dto.name());
        return groupMapper.toDto(group);
    }

    /** Apply new {@code orderIdx} values to a batch of groups. */
    @Transactional
    public List<GroupDto> reorder(GroupReorderDto dto) {
        for (GroupReorderDto.Item item : dto.items()) {
            GroupTable group = requireGroup(item.id());
            group.setOrderIdx(item.orderIdx());
        }
        return list();
    }

    /**
     * Delete a group. Refuses if the group still has members — admin must
     * move or delete the players first.
     */
    @Transactional
    public void delete(Long id) {
        GroupTable group = requireGroup(id);
        if (!playerRepository.findByGroupId(id).isEmpty()) {
            throw new IllegalStateException(
                    "Cannot delete group " + id + " — it still has players");
        }
        repository.delete(group);
    }

    private GroupWithPlayersDto withPlayers(GroupTable group) {
        GroupDto dto = groupMapper.toDto(group);
        List<PlayerDto> players = playerRepository.findByGroupId(group.getId()).stream()
                .sorted(Comparator.comparing(Player::getRank, Comparator.nullsLast(Comparator.naturalOrder())))
                .map(playerMapper::toDto)
                .toList();
        return new GroupWithPlayersDto(
                dto.id(), dto.name(), dto.tournamentId(), dto.orderIdx(), players);
    }

    private int nextOrderIdx(Long tournamentId) {
        return repository.findByTournamentIdOrderByOrderIdxAsc(tournamentId).stream()
                .mapToInt(GroupTable::getOrderIdx)
                .max()
                .orElse(-1) + 1;
    }

    private GroupTable requireGroup(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new NotFoundException(RESOURCE, id));
    }
}
