package com.exabyting.esports.standings;

import com.exabyting.esports.player.Player;
import com.exabyting.esports.player.PlayerStatus;

/**
 * One row of a group's standings table. Computed by {@link StandingsService}
 * from completed group-stage matches; persisted onto {@link Player} cached
 * columns (played/wins/.../points/rank/status) only when {@code apply()} runs.
 *
 * <p>Frontend type mirror: {@code frontend/src/api/types.ts → StandingRow}.
 *
 * @param player         the player this row describes
 * @param played         matches played
 * @param wins           wins
 * @param draws          draws
 * @param losses         losses
 * @param gf             goals for
 * @param ga             goals against
 * @param gd             goal difference ({@code gf - ga})
 * @param points         league points (3 / 1 / 0 per W / D / L)
 * @param yellowCards    yellow cards accumulated in group stage
 * @param redCards       red cards accumulated in group stage
 * @param fairPlayPoints {@code yellowCards + 2 * redCards}; lower is better
 * @param rank           1-based rank within the group
 * @param status         qualification status (SAFE / IN_RACE / ELIMINATED / NONE)
 */
public record StandingRow(
        Player player,
        int played,
        int wins,
        int draws,
        int losses,
        int gf,
        int ga,
        int gd,
        int points,
        int yellowCards,
        int redCards,
        int fairPlayPoints,
        int rank,
        PlayerStatus status
) {
}
