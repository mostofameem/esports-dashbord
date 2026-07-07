package com.exabyting.esports.standings;

import com.exabyting.esports.common.ApiResponse;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

/**
 * Public read endpoints for standings. Mounted at {@code /standings}; runtime
 * URLs follow {@code /api/public/standings/**}.
 */
@RestController
public class StandingsController {

    private final StandingsService standingsService;

    public StandingsController(StandingsService standingsService) {
        this.standingsService = standingsService;
    }

    /** All groups' standings, keyed by group id (insertion-ordered by group order_idx). */
    @GetMapping("/public/standings")
    public ApiResponse<Map<Long, List<StandingRow>>> all() {
        return ApiResponse.ok(standingsService.computeForAllGroups());
    }

    /** Standings for a single group. */
    @GetMapping("/public/standings/group")
    public ApiResponse<List<StandingRow>> forGroup(@RequestParam Long groupId) {
        return ApiResponse.ok(standingsService.computeForGroup(groupId));
    }
}
