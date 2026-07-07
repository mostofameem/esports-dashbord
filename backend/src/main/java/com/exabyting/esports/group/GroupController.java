package com.exabyting.esports.group;

import com.exabyting.esports.common.ApiResponse;
import com.exabyting.esports.group.dto.GroupCreateDto;
import com.exabyting.esports.group.dto.GroupDto;
import com.exabyting.esports.group.dto.GroupReorderDto;
import com.exabyting.esports.group.dto.GroupUpdateDto;
import com.exabyting.esports.group.dto.GroupWithPlayersDto;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Group endpoints. Mounted at {@code /groups} (context-path is {@code /api});
 * runtime URLs follow the {@code /api/public/groups/**} (open) and
 * {@code /api/admin/groups/**} (ROLE_ADMIN) split enforced by SecurityConfig.
 */
@RestController
public class GroupController {

    private final GroupService groupService;

    public GroupController(GroupService groupService) {
        this.groupService = groupService;
    }

    @GetMapping("/public/groups")
    public ApiResponse<List<GroupWithPlayersDto>> list() {
        return ApiResponse.ok(groupService.listWithPlayers());
    }

    @GetMapping("/public/groups/{id}/standings")
    public ApiResponse<GroupWithPlayersDto> standings(@PathVariable Long id) {
        return ApiResponse.ok(groupService.standings(id));
    }

    @PostMapping("/admin/groups")
    public ApiResponse<GroupDto> create(@Valid @RequestBody GroupCreateDto dto) {
        return ApiResponse.ok(groupService.create(dto));
    }

    @PutMapping("/admin/groups/{id}")
    public ApiResponse<GroupDto> rename(@PathVariable Long id,
                                        @Valid @RequestBody GroupUpdateDto dto) {
        return ApiResponse.ok(groupService.rename(id, dto));
    }

    @PutMapping("/admin/groups/reorder")
    public ApiResponse<List<GroupDto>> reorder(@Valid @RequestBody GroupReorderDto dto) {
        return ApiResponse.ok(groupService.reorder(dto));
    }

    @DeleteMapping("/admin/groups/{id}")
    public ApiResponse<Void> delete(@PathVariable Long id) {
        groupService.delete(id);
        return ApiResponse.ok();
    }
}
