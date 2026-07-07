package com.exabyting.esports.fixture;

import com.exabyting.esports.common.ApiResponse;
import com.exabyting.esports.fixture.dto.FixtureConfigDto;
import com.exabyting.esports.match.MatchDtoMapper;
import com.exabyting.esports.match.dto.MatchDto;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Admin-only fixture generation endpoints. Mounted at {@code /fixtures}; runtime
 * URLs follow {@code /api/admin/fixtures/**}.
 */
@RestController
public class FixtureController {

    private final FixtureService fixtureService;
    private final MatchDtoMapper matchDtoMapper;

    public FixtureController(FixtureService fixtureService, MatchDtoMapper matchDtoMapper) {
        this.fixtureService = fixtureService;
        this.matchDtoMapper = matchDtoMapper;
    }

    @PostMapping("/admin/fixtures/generate-group")
    public ApiResponse<List<MatchDto>> generateGroup(@Valid @RequestBody FixtureConfigDto config,
                                                     @org.springframework.web.bind.annotation.RequestParam Long groupId) {
        return ApiResponse.ok(fixtureService.generateGroupFixtures(groupId, config).stream()
                .map(matchDtoMapper::toListDto)
                .toList());
    }

    @PostMapping("/admin/fixtures/generate-all")
    public ApiResponse<List<MatchDto>> generateAll(@Valid @RequestBody FixtureConfigDto config) {
        return ApiResponse.ok(fixtureService.generateAllGroups(config).stream()
                .map(matchDtoMapper::toListDto)
                .toList());
    }

    @DeleteMapping("/admin/fixtures/group/{groupId}")
    public ApiResponse<Integer> clear(@PathVariable Long groupId) {
        return ApiResponse.ok(fixtureService.clearGroupFixtures(groupId));
    }
}
