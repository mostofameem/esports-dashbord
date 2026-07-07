package com.exabyting.esports.fixture.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.time.Instant;
import java.time.LocalTime;
import java.util.List;

/**
 * Configuration for fixture generation.
 *
 * <p>Each generated match gets one {@code scheduledAt} slot. Time slots cycle
 * through {@code matchesPerDay} matches before advancing to the next day in
 * the {@code daysPerWeek} window, then skipping to the next week until
 * {@code weeksToSpreadAcross} is exhausted.
 *
 * @param startDate            anchor date (midnight) — first match day
 * @param daysPerWeek          number of match-days per week (1–7)
 * @param matchesPerDay        number of matches slotted into each day
 * @param timeSlots            clock times cycled per day (e.g. 18:00, 18:30)
 * @param weeksToSpreadAcross  cap on weeks to span
 */
public record FixtureConfigDto(
        @NotNull Instant startDate,
        @Min(1) @NotNull Integer daysPerWeek,
        @Min(1) @NotNull Integer matchesPerDay,
        @NotNull List<LocalTime> timeSlots,
        @Min(1) @NotNull Integer weeksToSpreadAcross
) {
}
