package com.exabyting.esports.stats;

import com.exabyting.esports.match.dto.MatchDto;

/**
 * Snapshot of the dashboard — top-of-page summary cards + next-match + champion.
 *
 * <p>Field names mirror the FE {@code Dashboard} type in
 * {@code frontend/src/api/types.ts}.
 */
public record DashboardDto(
        String tournamentName,
        String status,
        String currentStage,
        MatchDto nextMatch,
        long matchesPlayed,
        long remainingMatches,
        long totalMatches,
        CurrentLeader currentLeader,
        CurrentTopScorer currentTopScorer,
        long totalGoals,
        long totalPlayers,
        long totalGroups,
        Champion champion,
        CardStats cards,
        FairPlayLeader fairPlayLeader
) {
    /** Leader by group-stage points. */
    public record CurrentLeader(
            Long playerId,
            String name,
            int points
    ) {
    }

    /** Top scorer by raw goal count. */
    public record CurrentTopScorer(
            Long playerId,
            String name,
            long goals
    ) {
    }

    /** Tournament champion, once the FINAL completes. */
    public record Champion(
            Long playerId,
            String name,
            String avatarUrl
    ) {
    }

    /** Tournament-wide card totals across completed matches. */
    public record CardStats(
            long totalYellow,
            long totalRed
    ) {
    }

    /** Player with the lowest non-zero fair-play points; null until any match played. */
    public record FairPlayLeader(
            Long playerId,
            String name,
            int fairPlayPoints
    ) {
    }
}
