package com.exabyting.esports.result;

import com.exabyting.esports.common.ApiResponse;
import com.exabyting.esports.match.dto.MatchDetailDto;
import com.exabyting.esports.result.dto.ResultDto;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/**
 * Result submission endpoints. Mounted at {@code /matches} so URLs nest cleanly
 * with the {@code MatchController} admin routes — runtime paths are
 * {@code /api/admin/matches/{id}/result}.
 */
@RestController
public class ResultController {

    private final ResultService resultService;

    public ResultController(ResultService resultService) {
        this.resultService = resultService;
    }

    /** First-time submission of a match result. */
    @PostMapping("/admin/matches/{id}/result")
    public ApiResponse<MatchDetailDto> submit(@PathVariable Long id,
                                              @Valid @RequestBody ResultDto dto) {
        return ApiResponse.ok(resultService.submitResult(id, dto));
    }

    /** Edit a previously-submitted result (re-runs standings recompute). */
    @PutMapping("/admin/matches/{id}/result")
    public ApiResponse<MatchDetailDto> edit(@PathVariable Long id,
                                            @Valid @RequestBody ResultDto dto) {
        return ApiResponse.ok(resultService.editResult(id, dto));
    }

    /** Revert a result — match returns to UPCOMING, goals cleared, standings recomputed. */
    @DeleteMapping("/admin/matches/{id}/result")
    public ApiResponse<Void> clear(@PathVariable Long id) {
        resultService.clearResult(id);
        return ApiResponse.ok();
    }
}
