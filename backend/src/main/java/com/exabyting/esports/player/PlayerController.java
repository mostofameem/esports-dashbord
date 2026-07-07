package com.exabyting.esports.player;

import com.exabyting.esports.common.ApiResponse;
import com.exabyting.esports.match.MatchService;
import com.exabyting.esports.player.dto.PlayerCreateDto;
import com.exabyting.esports.player.dto.PlayerDto;
import com.exabyting.esports.player.dto.PlayerStatsDto;
import com.exabyting.esports.player.dto.PlayerUpdateDto;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * REST endpoints for {@link Player} resources.
 *
 * <p>Mounted at {@code /players} (context-path is {@code /api}); runtime URLs:
 * <ul>
 *   <li>Public reads under {@code /api/public/players/**} (open).</li>
 *   <li>Admin writes under {@code /api/admin/players/**} (requires {@code ROLE_ADMIN}).</li>
 * </ul>
 */
@RestController
public class PlayerController {

    private final PlayerService playerService;
    private final MatchService matchService;

    public PlayerController(PlayerService playerService, MatchService matchService) {
        this.playerService = playerService;
        this.matchService = matchService;
    }

    @GetMapping("/public/players")
    public ApiResponse<List<PlayerDto>> list() {
        return ApiResponse.ok(playerService.list());
    }

    @GetMapping("/public/players/{id}")
    public ApiResponse<PlayerDto> get(@PathVariable Long id) {
        return ApiResponse.ok(playerService.get(id));
    }

    @GetMapping("/public/players/{id}/stats")
    public ApiResponse<PlayerStatsDto> stats(@PathVariable Long id) {
        PlayerDto player = playerService.get(id); // ensures player exists + provides name/avatar
        return ApiResponse.ok(new PlayerStatsDto(
                player.id(),
                player.name(),
                player.avatarUrl(),
                matchService.getRecentForPlayer(id, 5),
                List.of()
        ));
    }

    @PostMapping("/admin/players")
    public ApiResponse<PlayerDto> create(@Valid @RequestBody PlayerCreateDto dto) {
        return ApiResponse.ok(playerService.create(dto));
    }

    @PutMapping("/admin/players/{id}")
    public ApiResponse<PlayerDto> update(@PathVariable Long id,
                                         @Valid @RequestBody PlayerUpdateDto dto) {
        return ApiResponse.ok(playerService.update(id, dto));
    }

    @DeleteMapping("/admin/players/{id}")
    public ApiResponse<Void> delete(@PathVariable Long id) {
        playerService.delete(id);
        return ApiResponse.ok();
    }

    @PutMapping("/admin/players/{id}/avatar")
    public ApiResponse<PlayerDto> updateAvatar(@PathVariable Long id,
                                               @Valid @RequestBody AvatarDto body) {
        return ApiResponse.ok(playerService.updateAvatar(id, body.avatarUrl()));
    }

    @PutMapping("/admin/players/{id}/group")
    public ApiResponse<PlayerDto> assignGroup(@PathVariable Long id,
                                              @Valid @RequestBody GroupAssignDto body) {
        return ApiResponse.ok(playerService.assignGroup(id, body.groupId()));
    }

    public record AvatarDto(@NotNull String avatarUrl) {
    }

    public record GroupAssignDto(@NotNull Long groupId) {
    }
}
