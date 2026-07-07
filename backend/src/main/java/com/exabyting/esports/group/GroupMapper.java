package com.exabyting.esports.group;

import com.exabyting.esports.group.dto.GroupDto;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.ReportingPolicy;

/**
 * MapStruct mapper between {@link GroupTable} entities and group DTOs.
 */
@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE)
public interface GroupMapper {

    GroupDto toDto(GroupTable group);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "orderIdx", ignore = true)
    GroupTable toEntity(com.exabyting.esports.group.dto.GroupCreateDto dto);
}
