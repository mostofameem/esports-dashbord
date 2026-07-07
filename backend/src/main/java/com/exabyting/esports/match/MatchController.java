package com.exabyting.esports.match;

import com.exabyting.esports.common.ApiResponse;
import com.exabyting.esports.match.dto.MatchCreateDto;
import com.exabyting.esports.match.dto.MatchDetailDto;
import com.exabyting.esports.match.dto.MatchDto;
import com.exabyting.esports.match.dto.MatchReorderDto;
import com.exabyting.esports.match.dto.MatchUpdateDto;
import com.exabyting.esports.player.dto.MatchSummaryDto;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import org.springframework.data.domain.Page;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Match endpoints. Mounted at {@code /matches} (context-path is {@code /api});
 * runtime URLs follow the {@code /api/public/matches/**} (open) and
 * {@code /api/admin/matches/**} (ROLE_ADMIN) split.
 */
@RestController
public class MatchController {

    private final MatchService matchService;

    public MatchController(MatchService matchService) {
        this.matchService = matchService;
    }

    @GetMapping("/public/matches")
    public ApiResponse<List<MatchDto>> list(
            @RequestParam(required = false) Stage stage,
            @RequestParam(required = false) Long groupId,
            @RequestParam(required = false) Integer week,
            @RequestParam(required = false) MatchStatus status
    ) {
        return ApiResponse.ok(matchService.list(stage, groupId, week, status));
    }

    /**
     * Admin listing — server-side filter (stage, status) + pagination. Returns
     * a Spring {@link Page} so the client gets {@code content}, {@code totalElements},
     * {@code totalPages}, etc. Sort is fixed server-side (displayOrder, scheduledAt).
     */
    @GetMapping("/admin/matches")
    public ApiResponse<Page<MatchDto>> listForAdmin(
            @RequestParam(required = false) Stage stage,
            @RequestParam(required = false) MatchStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return ApiResponse.ok(matchService.listForAdmin(stage, status, page, size));
    }

    @GetMapping("/public/matches/next")
    public ApiResponse<MatchDto> next() {
        return ApiResponse.ok(matchService.next());
    }

    @GetMapping("/public/matches/{id}")
    public ApiResponse<MatchDetailDto> get(@PathVariable Long id) {
        return ApiResponse.ok(matchService.get(id));
    }

    @GetMapping("/public/matches/player/{playerId}")
    public ApiResponse<List<MatchSummaryDto>> recentForPlayer(
            @PathVariable Long playerId,
            @RequestParam(required = false, defaultValue = "5") int limit
    ) {
        return ApiResponse.ok(matchService.getRecentForPlayer(playerId, limit));
    }

    @PostMapping("/admin/matches")
    public ApiResponse<MatchDto> create(@Valid @RequestBody MatchCreateDto dto) {
        return ApiResponse.ok(matchService.create(dto));
    }

    @PutMapping("/admin/matches/{id}")
    public ApiResponse<MatchDto> update(@PathVariable Long id,
                                        @Valid @RequestBody MatchUpdateDto dto) {
        return ApiResponse.ok(matchService.update(id, dto));
    }

    @PutMapping("/admin/matches/reorder")
    public ApiResponse<Page<MatchDto>> reorder(@Valid @RequestBody MatchReorderDto dto) {
        return ApiResponse.ok(matchService.reorder(dto));
    }

    @DeleteMapping("/admin/matches/{id}")
    public ApiResponse<Void> delete(@PathVariable Long id) {
        matchService.delete(id);
        return ApiResponse.ok();
    }

    @DeleteMapping("/admin/matches/batch")
    public ApiResponse<Void> deleteBatch(@Valid @RequestBody BatchDeleteDto body) {
        matchService.deleteMany(body.ids());
        return ApiResponse.ok();
    }

    public record BatchDeleteDto(@NotNull List<Long> ids) {
    }

    @PostMapping("/admin/matches/{id}/live")
    public ApiResponse<MatchDto> setLive(@PathVariable Long id) {
        return ApiResponse.ok(matchService.setLive(id));
    }

    @PostMapping("/admin/matches/{id}/cancel")
    public ApiResponse<MatchDto> cancel(@PathVariable Long id) {
        return ApiResponse.ok(matchService.cancel(id));
    }
}
