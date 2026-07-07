package com.exabyting.esports.tournament;

/**
 * Lifecycle status of the single active tournament row.
 *
 * <p>Progression: {@link #DRAFT} → {@link #ACTIVE} → {@link #COMPLETED}.
 */
public enum TournamentStatus {
    DRAFT,
    ACTIVE,
    COMPLETED
}
