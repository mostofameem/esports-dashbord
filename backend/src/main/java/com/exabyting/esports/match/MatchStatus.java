package com.exabyting.esports.match;

/**
 * Lifecycle status of a match.
 *
 * <p>Progression: {@link #UPCOMING} → {@link #LIVE} → {@link #COMPLETED}.
 * {@link #CANCELLED} is a terminal side-state for matches that won't be played.
 */
public enum MatchStatus {
    UPCOMING,
    LIVE,
    COMPLETED,
    CANCELLED
}
