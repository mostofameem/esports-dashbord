package com.exabyting.esports.standings;

import com.exabyting.esports.common.ApiResponse;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

/**
 * Admin debug endpoints for standings troubleshooting. Mounted at {@code /debug};
 * runtime URLs follow {@code /api/admin/debug/**} (ROLE_ADMIN only).
 */
@RestController
public class DebugController {

    private final StandingsService standingsService;
    private final HeadToHeadService headToHeadService;

    public DebugController(StandingsService standingsService,
                           HeadToHeadService headToHeadService) {
        this.standingsService = standingsService;
        this.headToHeadService = headToHeadService;
    }

    /** Force-recompute every group's standings + persist cached columns. */
    @PostMapping("/admin/debug/recompute-standings")
    public ApiResponse<Void> recompute() {
        standingsService.recomputeAll();
        return ApiResponse.ok();
    }

    /** Inspect head-to-head tiers for one or more groups; empty list = all groups. */
    @GetMapping("/admin/debug/head-to-head")
    public ApiResponse<Map<Long, List<HeadToHeadService.H2HTier>>> headToHead(
            @RequestParam(required = false) List<Long> groupIds
    ) {
        return ApiResponse.ok(headToHeadService.computeForGroups(groupIds));
    }
}
