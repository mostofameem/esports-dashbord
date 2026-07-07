package com.exabyting.esports.player;

/**
 * Cached qualification status for a player within their group.
 *
 * <p>Derived from current standings + remaining matches by
 * {@code StandingsService}; persisted on {@link Player} only as a cache.
 * Matches the {@code player.status} CHECK constraint in
 * {@code V1__create_core_tables.sql}.
 */
public enum PlayerStatus {

    /** Default before the group stage begins. */
    NONE,

    /** Mathematically guaranteed to qualify (top N in group, all matches done). */
    SAFE,

    /** Could still qualify or be eliminated depending on remaining results. */
    IN_RACE,

    /** Can no longer qualify for the knockout stage. */
    ELIMINATED
}
