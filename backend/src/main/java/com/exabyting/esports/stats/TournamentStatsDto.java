package com.exabyting.esports.stats;

/**
 * Aggregate tournament-wide stats returned by {@code GET /api/public/stats}.
 *
 * <p>All optional fields are {@code null} when no relevant data exists (e.g.
 * before any matches are played).
 */
public record TournamentStatsDto(
        long totalGoals,
        long totalMatches,
        long matchesPlayed,
        long totalPlayers,
        long totalGroups,
        double avgGoalsPerMatch,
        BiggestWin biggestWin,
        PlayerStat topScorer,
        PlayerStat mostWins,
        PlayerStat bestGd,
        PlayerStat longestWinStreak,
        PlayerStat cleanSheets,
        MostGoalsInMatch mostGoalsInMatch,
        CardStats cards,
        PlayerStat fairPlayLeader
) {
    /** Match-level summary of the biggest-margin result. */
    public record BiggestWin(
            Long matchId,
            String winnerName,
            String loserName,
            int winnerScore,
            int loserScore
    ) {
    }

    /** Single-player aggregate row — used for top-scorer, most-wins, etc. */
    public record PlayerStat(
            Long playerId,
            String name,
            long value
    ) {
    }

    /** Match with the most combined goals. */
    public record MostGoalsInMatch(
            Long matchId,
            String playerAName,
            String playerBName,
            int totalGoals
    ) {
    }

    /** Tournament-wide card totals across completed matches. */
    public record CardStats(
            long totalYellow,
            long totalRed
    ) {
    }
}
