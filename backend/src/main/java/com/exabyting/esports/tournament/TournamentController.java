package com.exabyting.esports.tournament;

import com.exabyting.esports.common.ApiResponse;
import com.exabyting.esports.tournament.dto.CompleteDto;
import com.exabyting.esports.tournament.dto.ResetDto;
import com.exabyting.esports.tournament.dto.StageDto;
import com.exabyting.esports.tournament.dto.TournamentDto;
import com.exabyting.esports.tournament.dto.TournamentUpdateDto;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Tournament endpoints. Context-path is {@code /api}; runtime URLs:
 * <ul>
 *   <li>{@code GET /api/public/tournament} — basic tournament info.</li>
 *   <li>{@code POST/PUT /api/admin/tournament/**} — admin mutations.</li>
 * </ul>
 */
@RestController
public class TournamentController {

    private final TournamentService tournamentService;

    public TournamentController(TournamentService tournamentService) {
        this.tournamentService = tournamentService;
    }

    @GetMapping("/public/tournament")
    public ApiResponse<TournamentDto> get() {
        return ApiResponse.ok(tournamentService.getActive());
    }

    @GetMapping("/public/tournaments")
    public ApiResponse<List<TournamentDto>> list() {
        return ApiResponse.ok(tournamentService.list());
    }

    @PostMapping("/admin/tournament/start")
    public ApiResponse<TournamentDto> start() {
        return ApiResponse.ok(tournamentService.start());
    }

    @PostMapping("/admin/tournament/advance")
    public ApiResponse<TournamentDto> advance(@Valid @RequestBody StageDto dto) {
        return ApiResponse.ok(tournamentService.advanceTo(dto));
    }

    @PostMapping("/admin/tournament/complete")
    public ApiResponse<TournamentDto> complete(@Valid @RequestBody CompleteDto dto) {
        return ApiResponse.ok(tournamentService.complete(dto));
    }

    @PostMapping("/admin/tournament/reset")
    public ApiResponse<TournamentDto> reset(@Valid @RequestBody ResetDto dto) {
        return ApiResponse.ok(tournamentService.reset(dto));
    }

    @PutMapping("/admin/tournament")
    public ApiResponse<TournamentDto> update(@Valid @RequestBody TournamentUpdateDto dto) {
        return ApiResponse.ok(tournamentService.updateSettings(dto));
    }
}
