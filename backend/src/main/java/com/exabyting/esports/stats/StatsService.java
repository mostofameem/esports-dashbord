package com.exabyting.esports.stats;

import com.exabyting.esports.goal.GoalRepository;
import com.exabyting.esports.group.GroupRepository;
import com.exabyting.esports.match.Match;
import com.exabyting.esports.match.MatchRepository;
import com.exabyting.esports.match.MatchStatus;
import com.exabyting.esports.player.Player;
import com.exabyting.esports.player.PlayerRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

/**
 * Aggregates tournament-wide statistics for the public stats page.
 *
 * <p>Computed from cached standings (played/wins/gf/ga/gd) where possible; for
 * things that aren't cached (longest win streak, biggest win, most goals in a
 * match) we fold over completed matches directly.
 */
@Service
public class StatsService {

    private final GoalRepository goalRepository;
    private final GroupRepository groupRepository;
    private final PlayerRepository playerRepository;
    private final MatchRepository matchRepository;

    public StatsService(
            GoalRepository goalRepository,
            GroupRepository groupRepository,
            PlayerRepository playerRepository,
            MatchRepository matchRepository
    ) {
        this.goalRepository = goalRepository;
        this.groupRepository = groupRepository;
        this.playerRepository = playerRepository;
        this.matchRepository = matchRepository;
    }

    @Transactional(readOnly = true)
    public TournamentStatsDto tournamentStats() {
        List<Match> allMatches = matchRepository.findAll();
        List<Match> completed = allMatches.stream()
                .filter(m -> m.getStatus() == MatchStatus.COMPLETED)
                .sorted(Comparator.comparing(
                        Match::getScheduledAt,
                        Comparator.nullsLast(Comparator.naturalOrder())))
                .toList();
        long totalPlayers = playerRepository.count();
        long totalGroups = groupRepository.count();

        long totalGoals = completed.stream()
                .mapToLong(StatsService::matchGoals)
                .sum();
        long matchesPlayed = completed.size();
        long totalMatches = allMatches.stream()
                .filter(m -> m.getStatus() != MatchStatus.CANCELLED)
                .count();
        double avg = matchesPlayed == 0 ? 0.0
                : Math.round((totalGoals * 100.0 / matchesPlayed)) / 100.0;

        TournamentStatsDto.BiggestWin biggestWin = computeBiggestWin(completed);
        TournamentStatsDto.PlayerStat topScorer = computeTopScorer();
        TournamentStatsDto.PlayerStat mostWins = extremaByPlayerStat(
                p -> p.getPlayed() > 0 ? (long) p.getWins() : null, true);
        TournamentStatsDto.PlayerStat bestGd = extremaByPlayerStat(
                p -> p.getPlayed() > 0 ? (long) p.getGd() : null, true);
        TournamentStatsDto.PlayerStat longestWinStreak = computeLongestWinStreak(completed);
        TournamentStatsDto.PlayerStat cleanSheets = extremaByPlayerStat(
                p -> p.getPlayed() > 0 ? (long) countCleanSheets(p.getId(), completed) : null, true);
        TournamentStatsDto.MostGoalsInMatch mostGoalsInMatch = computeMostGoalsInMatch(completed);
        TournamentStatsDto.CardStats cardStats = computeCardStats(completed);
        TournamentStatsDto.PlayerStat fairPlayLeader = extremaByPlayerStat(
                p -> p.getPlayed() > 0 ? (long) p.getFairPlayPoints() : null, false);

        return new TournamentStatsDto(
                totalGoals,
                totalMatches,
                matchesPlayed,
                totalPlayers,
                totalGroups,
                avg,
                biggestWin,
                topScorer,
                mostWins,
                bestGd,
                longestWinStreak,
                cleanSheets,
                mostGoalsInMatch,
                cardStats,
                fairPlayLeader
        );
    }

    private TournamentStatsDto.CardStats computeCardStats(List<Match> completed) {
        long yellow = 0;
        long red = 0;
        for (Match m : completed) {
            yellow += m.getYellowA() + m.getYellowB();
            red += m.getRedA() + m.getRedB();
        }
        return new TournamentStatsDto.CardStats(yellow, red);
    }

    private static int matchGoals(Match m) {
        int sa = m.getScoreA() == null ? 0 : m.getScoreA();
        int sb = m.getScoreB() == null ? 0 : m.getScoreB();
        return sa + sb;
    }

    private TournamentStatsDto.BiggestWin computeBiggestWin(List<Match> completed) {
        Match best = null;
        int bestMargin = -1;
        for (Match m : completed) {
            Integer sa = m.getScoreA();
            Integer sb = m.getScoreB();
            if (sa == null || sb == null) {
                continue;
            }
            int margin = Math.abs(sa - sb);
            if (margin > bestMargin) {
                bestMargin = margin;
                best = m;
            }
        }
        if (best == null || bestMargin <= 0) {
            return null;
        }
        Integer sa = best.getScoreA();
        Integer sb = best.getScoreB();
        Long winnerId = best.getWinnerId();
        Long loserId = winnerId == null
                ? null
                : (winnerId.equals(best.getPlayerAId()) ? best.getPlayerBId() : best.getPlayerAId());
        if (winnerId == null || loserId == null) {
            return null;
        }
        Player winner = playerRepository.findById(winnerId).orElse(null);
        Player loser = playerRepository.findById(loserId).orElse(null);
        if (winner == null || loser == null) {
            return null;
        }
        int winnerScore = Math.max(sa, sb);
        int loserScore = Math.min(sa, sb);
        return new TournamentStatsDto.BiggestWin(
                best.getId(),
                winner.getName(),
                loser.getName(),
                winnerScore,
                loserScore
        );
    }

    private TournamentStatsDto.PlayerStat computeTopScorer() {
        return goalRepository.findTopScorers(org.springframework.data.domain.PageRequest.of(0, 1))
                .stream()
                .findFirst()
                .map(row -> {
                    Player p = playerRepository.findById(row.getPlayerId()).orElse(null);
                    if (p == null) {
                        return null;
                    }
                    return new TournamentStatsDto.PlayerStat(
                            p.getId(),
                            p.getName(),
                            row.getGoalCount()
                    );
                })
                .orElse(null);
    }

    /** Single-pass maxima over a per-player extracted value. Skips players with null values. */
    private TournamentStatsDto.PlayerStat extremaByPlayerStat(
            java.util.function.Function<Player, Long> extractor,
            boolean maxNotMin
    ) {
        Player leader = null;
        long best = maxNotMin ? Long.MIN_VALUE : Long.MAX_VALUE;
        for (Player p : playerRepository.findAll()) {
            Long val = extractor.apply(p);
            if (val == null) {
                continue;
            }
            if ((maxNotMin && val > best) || (!maxNotMin && val < best)) {
                best = val;
                leader = p;
            }
        }
        if (leader == null) {
            return null;
        }
        return new TournamentStatsDto.PlayerStat(leader.getId(), leader.getName(), best);
    }

    private TournamentStatsDto.PlayerStat computeLongestWinStreak(List<Match> completed) {
        // For each player, walk matches in chronological order and track the longest run of wins.
        Map<Long, Integer> longest = new HashMap<>();
        Map<Long, Integer> current = new HashMap<>();
        for (Match m : completed) {
            Long winnerId = m.getWinnerId();
            Long aId = m.getPlayerAId();
            Long bId = m.getPlayerBId();
            if (winnerId == null) {
                // Draw breaks both streaks.
                current.put(aId, 0);
                current.put(bId, 0);
                continue;
            }
            Long loserId = winnerId.equals(aId) ? bId : aId;
            int newStreak = current.getOrDefault(winnerId, 0) + 1;
            current.put(winnerId, newStreak);
            longest.merge(winnerId, newStreak, Math::max);
            current.put(loserId, 0);
        }
        Map.Entry<Long, Integer> best = longest.entrySet().stream()
                .max(Map.Entry.comparingByValue())
                .orElse(null);
        if (best == null || best.getValue() <= 0) {
            return null;
        }
        Player p = playerRepository.findById(best.getKey()).orElse(null);
        if (p == null) {
            return null;
        }
        return new TournamentStatsDto.PlayerStat(p.getId(), p.getName(), best.getValue());
    }

    private long countCleanSheets(Long playerId, List<Match> completed) {
        return completed.stream()
                .filter(m -> Objects.equals(m.getPlayerAId(), playerId)
                        || Objects.equals(m.getPlayerBId(), playerId))
                .filter(m -> {
                    Integer conceded = Objects.equals(m.getPlayerAId(), playerId)
                            ? m.getScoreB()
                            : m.getScoreA();
                    return conceded != null && conceded == 0;
                })
                .count();
    }

    private TournamentStatsDto.MostGoalsInMatch computeMostGoalsInMatch(List<Match> completed) {
        Match best = null;
        int bestGoals = -1;
        for (Match m : completed) {
            int total = matchGoals(m);
            if (total > bestGoals) {
                bestGoals = total;
                best = m;
            }
        }
        if (best == null || bestGoals < 0) {
            return null;
        }
        Player a = playerRepository.findById(best.getPlayerAId()).orElse(null);
        Player b = playerRepository.findById(best.getPlayerBId()).orElse(null);
        if (a == null || b == null) {
            return null;
        }
        return new TournamentStatsDto.MostGoalsInMatch(
                best.getId(),
                a.getName(),
                b.getName(),
                bestGoals
        );
    }
}
