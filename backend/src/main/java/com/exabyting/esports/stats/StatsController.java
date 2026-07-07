package com.exabyting.esports.stats;

import com.exabyting.esports.common.ApiResponse;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Public stats endpoints. Mounted at {@code /stats}; runtime URLs follow
 * {@code /api/public/stats/**}.
 */
@RestController
public class StatsController {

    private final StatsService statsService;

    public StatsController(StatsService statsService) {
        this.statsService = statsService;
    }

    /** Tournament-wide aggregate stats. */
    @GetMapping("/public/stats")
    public ApiResponse<TournamentStatsDto> tournamentStats() {
        return ApiResponse.ok(statsService.tournamentStats());
    }
}
