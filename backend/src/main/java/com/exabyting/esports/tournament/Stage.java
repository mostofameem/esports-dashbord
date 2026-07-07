package com.exabyting.esports.tournament;

/**
 * Coarse-grained tournament stage. Stored on {@link Tournament#currentStage}.
 *
 * <p>Forward progression only: {@link #REGISTRATION} → {@link #GROUP_STAGE} →
 * {@link #KNOCKOUT} → {@link #COMPLETED}. The order of declaration here is the
 * order used by {@link TournamentService#advanceTo(Stage)} for validation.
 */
public enum Stage {
    REGISTRATION,
    GROUP_STAGE,
    KNOCKOUT,
    COMPLETED
}
