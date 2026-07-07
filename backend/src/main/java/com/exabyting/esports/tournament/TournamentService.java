package com.exabyting.esports.tournament;

import com.exabyting.esports.common.NotFoundException;
import com.exabyting.esports.tournament.dto.CompleteDto;
import com.exabyting.esports.tournament.dto.ResetDto;
import com.exabyting.esports.tournament.dto.StageDto;
import com.exabyting.esports.tournament.dto.TournamentDto;
import com.exabyting.esports.tournament.dto.TournamentUpdateDto;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

/**
 * Business logic for the single active {@link Tournament} row.
 *
 * <p>Stage progression is forward-only and validated via {@link Stage}'s
 * declaration order. Reset is destructive at the field level here — full
 * match+goal cleanup lands with tasks 1.5/1.6 (see {@link #reset(ResetDto)}).
 */
@Service
public class TournamentService {

    private static final String RESOURCE = "Tournament";
    private static final String RESET_CONFIRM = "RESET";

    private final TournamentRepository repository;

    public TournamentService(TournamentRepository repository) {
        this.repository = repository;
    }

    /** The active tournament — first ACTIVE, else first DRAFT, else 404. */
    @Transactional(readOnly = true)
    public TournamentDto getActive() {
        return toDto(findActive());
    }

    /** All tournaments ordered by id (for the admin tournament selector). */
    @Transactional(readOnly = true)
    public List<TournamentDto> list() {
        return repository.findAllByOrderByIdAsc().stream()
                .map(this::toDto)
                .toList();
    }

    /** Flip status to ACTIVE and stage to GROUP_STAGE; record startedAt. */
    @Transactional
    public TournamentDto start() {
        Tournament tournament = findActive();
        tournament.setStatus(TournamentStatus.ACTIVE);
        tournament.setCurrentStage(Stage.GROUP_STAGE);
        tournament.setStartedAt(Instant.now());
        return toDto(tournament);
    }

    /**
     * Move the tournament to a new stage. Forward-only — declaring a stage
     * earlier than the current one throws {@link IllegalStateException}.
     */
    @Transactional
    public TournamentDto advanceTo(StageDto dto) {
        Tournament tournament = findActive();
        Stage target = dto.stage();
        if (target.ordinal() < tournament.getCurrentStage().ordinal()) {
            throw new IllegalStateException(
                    "Cannot regress stage from " + tournament.getCurrentStage()
                            + " to " + target);
        }
        tournament.setCurrentStage(target);
        return toDto(tournament);
    }

    /** Mark tournament complete with the given champion. */
    @Transactional
    public TournamentDto complete(CompleteDto dto) {
        Tournament tournament = findActive();
        tournament.setStatus(TournamentStatus.COMPLETED);
        tournament.setCurrentStage(Stage.COMPLETED);
        tournament.setEndedAt(Instant.now());
        tournament.setChampionPlayerId(dto.championPlayerId());
        return toDto(tournament);
    }

    /**
     * Destructive reset. Requires {@code confirm == "RESET"} (case-sensitive).
     *
     * <p>TODO tasks 1.5/1.6: once {@code MatchRepository} and
     * {@code GoalRepository} exist, also delete all matches and goals and
     * zero out cached player stats. For now only the tournament row is reset.
     */
    @Transactional
    public TournamentDto reset(ResetDto dto) {
        if (!RESET_CONFIRM.equals(dto.confirm())) {
            throw new IllegalArgumentException(
                    "Reset requires confirm=\"RESET\"");
        }
        Tournament tournament = findActive();
        tournament.setStatus(TournamentStatus.DRAFT);
        tournament.setCurrentStage(Stage.REGISTRATION);
        tournament.setStartedAt(null);
        tournament.setEndedAt(null);
        tournament.setChampionPlayerId(null);
        return toDto(tournament);
    }

    /** Rename the active tournament. */
    @Transactional
    public TournamentDto updateSettings(TournamentUpdateDto dto) {
        Tournament tournament = findActive();
        if (dto.name() != null && !dto.name().isBlank()) {
            tournament.setName(dto.name());
        }
        return toDto(tournament);
    }

    private Tournament findActive() {
        return repository.findFirstByStatus(TournamentStatus.ACTIVE)
                .or(() -> repository.findFirstByStatus(TournamentStatus.DRAFT))
                .orElseThrow(() -> new NotFoundException(RESOURCE, "active"));
    }

    private TournamentDto toDto(Tournament tournament) {
        return new TournamentDto(
                tournament.getId(),
                tournament.getName(),
                tournament.getStatus(),
                tournament.getCurrentStage(),
                tournament.getStartedAt(),
                tournament.getEndedAt(),
                tournament.getChampionPlayerId()
        );
    }
}
