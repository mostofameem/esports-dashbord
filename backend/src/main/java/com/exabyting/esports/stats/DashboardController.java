package com.exabyting.esports.stats;

import com.exabyting.esports.common.ApiResponse;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Public dashboard endpoint. Runtime URL is
 * {@code /api/public/tournament/dashboard}.
 */
@RestController
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    /** Aggregated dashboard snapshot. */
    @GetMapping("/public/tournament/dashboard")
    public ApiResponse<DashboardDto> dashboard() {
        return ApiResponse.ok(dashboardService.buildDashboard());
    }
}
