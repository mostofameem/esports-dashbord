package com.exabyting.esports.knockout;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.util.List;

/**
 * Request body for {@code POST /api/admin/knockout/generate}. Lets the admin
 * pick how the four QF pairings are composed from group standings, instead of
 * the hardcoded cross-pool pattern.
 *
 * <p>Each seed string is a 2-char code: a group letter from {@code SEED_ORDER}
 * ({@code A..D}) followed by the finishing position ({@code 1} or {@code 2}).
 * Examples: {@code "A1"} = winner of group A, {@code "D2"} = runner-up of
 * group D.
 *
 * @param quarterfinals exactly four seed pairs; the eight slot strings across
 *                      all pairs must be unique (server-side defense-in-depth,
 *                      the UI also enforces uniqueness)
 */
public record BracketSeedDto(
        @Valid @NotEmpty @Size(min = 4, max = 4) List<SeedPair> quarterfinals
) {
    public record SeedPair(@NotBlank String a, @NotBlank String b) {
    }
}
