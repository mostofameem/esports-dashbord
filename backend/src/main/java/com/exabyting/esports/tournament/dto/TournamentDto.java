package com.exabyting.esports.tournament.dto;

import com.exabyting.esports.tournament.Stage;
import com.exabyting.esports.tournament.TournamentStatus;

import java.time.Instant;

/**
 * Public/admin view of {@link com.exabyting.esports.tournament.Tournament}.
 *
 * @param id               primary key
 * @param name             display name
 * @param status           {@link TournamentStatus}
 * @param currentStage     {@link Stage}
 * @param startedAt        when the tournament flipped to ACTIVE
 * @param endedAt          when the tournament flipped to COMPLETED
 * @param championPlayerId FK to player; non-null only when status is COMPLETED
 */
public record TournamentDto(
        Long id,
        String name,
        TournamentStatus status,
        Stage currentStage,
        Instant startedAt,
        Instant endedAt,
        Long championPlayerId
) {
}
