package com.exabyting.esports.goal;

import com.exabyting.esports.common.ApiResponse;
import com.exabyting.esports.goal.dto.ScorerBreakdownDto;
import com.exabyting.esports.goal.dto.ScorerDto;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Public read endpoints for goals. Mounted at {@code /scorers}; runtime URLs
 * follow {@code /api/public/scorers/**}.
 */
@RestController
public class GoalController {

    private final GoalService goalService;

    public GoalController(GoalService goalService) {
        this.goalService = goalService;
    }

    /**
     * Top-scorer leaderboard, ordered by goals desc.
     *
     * @param limit max rows (default 20)
     */
    @GetMapping("/public/scorers")
    public ApiResponse<List<ScorerDto>> topScorers(
            @RequestParam(required = false, defaultValue = "20") int limit
    ) {
        return ApiResponse.ok(goalService.topScorers(limit));
    }

    /** Per-player scorer breakdown. */
    @GetMapping("/public/scorers/{playerId}/breakdown")
    public ApiResponse<ScorerBreakdownDto> breakdown(@PathVariable Long playerId) {
        return ApiResponse.ok(goalService.breakdown(playerId));
    }
}
