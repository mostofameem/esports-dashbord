package com.exabyting.esports.player;

import com.exabyting.esports.player.dto.PlayerCreateDto;
import com.exabyting.esports.player.dto.PlayerDto;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.ReportingPolicy;

/**
 * MapStruct mapper between {@link Player} entities and the player DTOs.
 *
 * <p>Component model is {@code spring} (also enforced globally in {@code pom.xml}
 * via {@code -Amapstruct.defaultComponentModel=spring}).
 */
@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE)
public interface PlayerMapper {

    /** Entity → response DTO. */
    PlayerDto toDto(Player player);

    /**
     * Create DTO → new entity.
     *
     * <p>{@code id}, {@code createdAt}, and all cached standings columns are
     * ignored — the entity's field defaults (and SQL defaults) take effect.
     */
    @Mapping(target = "id", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "played", ignore = true)
    @Mapping(target = "wins", ignore = true)
    @Mapping(target = "draws", ignore = true)
    @Mapping(target = "losses", ignore = true)
    @Mapping(target = "gf", ignore = true)
    @Mapping(target = "ga", ignore = true)
    @Mapping(target = "gd", ignore = true)
    @Mapping(target = "points", ignore = true)
    @Mapping(target = "yellowCards", ignore = true)
    @Mapping(target = "redCards", ignore = true)
    @Mapping(target = "fairPlayPoints", ignore = true)
    @Mapping(target = "rank", ignore = true)
    @Mapping(target = "status", ignore = true)
    Player toEntity(PlayerCreateDto dto);
}
