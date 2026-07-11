package com.exabyting.esports.standings;

import com.exabyting.esports.common.NotFoundException;
import com.exabyting.esports.group.GroupRepository;
import com.exabyting.esports.group.GroupTable;
import com.exabyting.esports.match.Match;
import com.exabyting.esports.match.MatchRepository;
import com.exabyting.esports.match.MatchStatus;
import com.exabyting.esports.match.Stage;
import com.exabyting.esports.player.Player;
import com.exabyting.esports.player.PlayerRepository;
import com.exabyting.esports.player.PlayerStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Computes group-stage standings from completed matches.
 *
 * <p><b>Ranking cascade</b>:</p>
 * <ol>
 *   <li>Points desc</li>
 *   <li>Goal difference desc</li>
 *   <li>Goals for desc</li>
 *   <li>Head-to-head mini-league among tied players (points → GD → GF)</li>
 *   <li>Alphabetical asc</li>
 * </ol>
 *
 * <p><b>Qualification status</b> (default top-2 qualifies per group):</p>
 * <ul>
 *   <li>All group matches completed → top N marked SAFE, rest ELIMINATED</li>
 *   <li>Matches remaining → enumerate all W/D/L outcomes: SAFE if the player
 *       qualifies in every outcome, ELIMINATED if in none, IN_RACE otherwise</li>
 * </ul>
 *
 * <p>The 3^N enumeration is capped at {@link #MAX_SIMULATION_BRANCHES} branches;
 * beyond that the simulation is skipped and everyone falls back to IN_RACE.
 */
@Service
public class StandingsService {

    /** Default number of qualification spots per group. */
    public static final int DEFAULT_QUALIFYING_SPOTS = 2;

    /** Hard cap on number of remaining matches we'll enumerate (3^9 ≈ 19.7K). */
    static final int MAX_SIMULATION_BRANCHES = 9;

    private static final String RESOURCE_GROUP = "Group";

    private final PlayerRepository playerRepository;
    private final MatchRepository matchRepository;
    private final GroupRepository groupRepository;

    public StandingsService(
            PlayerRepository playerRepository,
            MatchRepository matchRepository,
            GroupRepository groupRepository
    ) {
        this.playerRepository = playerRepository;
        this.matchRepository = matchRepository;
        this.groupRepository = groupRepository;
    }

    // ---- read paths --------------------------------------------------------

    /** Ordered standings for one group, with rank + status assigned. */
    @Transactional(readOnly = true)
    public List<StandingRow> computeForGroup(Long groupId) {
        return computeForGroup(groupId, DEFAULT_QUALIFYING_SPOTS);
    }

    /** Variant allowing the caller to override the qualifying-spot count. */
    @Transactional(readOnly = true)
    public List<StandingRow> computeForGroup(Long groupId, int qualifyingSpots) {
        GroupTable group = groupRepository.findById(groupId)
                .orElseThrow(() -> new NotFoundException(RESOURCE_GROUP, groupId));
        List<Player> players = playerRepository.findByGroupId(groupId);
        if (players.isEmpty()) {
            return List.of();
        }
        List<Match> allGroupMatches = matchRepository.findByGroupIdOrderByScheduledAtAsc(groupId).stream()
                .filter(m -> m.getStage() == Stage.GROUP)
                .toList();
        // Mutable: enumerateAndScore uses this as a backtracking scratch list (.add/.remove).
        List<Outcome> completed = new ArrayList<>(
                allGroupMatches.stream()
                        .filter(m -> m.getStatus() == MatchStatus.COMPLETED)
                        .map(Outcome::from)
                        .toList());
        List<Match> remaining = allGroupMatches.stream()
                .filter(m -> m.getStatus() == MatchStatus.UPCOMING || m.getStatus() == MatchStatus.LIVE)
                .toList();

        List<StandingRow> base = rankWithTiebreakers(players, completed);
        Map<Long, PlayerStatus> statusByPlayer = computeStatuses(
                players, completed, remaining, qualifyingSpots, base);
        return assignRankAndStatus(base, statusByPlayer);
    }

    /** Standings for every group, keyed by group id (insertion-ordered by group order_idx). */
    @Transactional(readOnly = true)
    public Map<Long, List<StandingRow>> computeForAllGroups() {
        Map<Long, List<StandingRow>> out = new LinkedHashMap<>();
        for (GroupTable g : groupRepository.findAllByOrderByOrderIdxAsc()) {
            out.put(g.getId(), computeForGroup(g.getId()));
        }
        return out;
    }

    // ---- write path --------------------------------------------------------

    /** Persist recomputed rank + cached standings columns for one group's players. */
    @Transactional
    public void apply(Long groupId) {
        apply(groupId, DEFAULT_QUALIFYING_SPOTS);
    }

    /** Variant exposing the qualifying-spot count. */
    @Transactional
    public void apply(Long groupId, int qualifyingSpots) {
        List<StandingRow> rows = computeForGroup(groupId, qualifyingSpots);
        for (StandingRow row : rows) {
            Player p = row.player();
            p.setPlayed(row.played());
            p.setWins(row.wins());
            p.setDraws(row.draws());
            p.setLosses(row.losses());
            p.setGf(row.gf());
            p.setGa(row.ga());
            p.setGd(row.gd());
            p.setPoints(row.points());
            p.setYellowCards(row.yellowCards());
            p.setRedCards(row.redCards());
            p.setFairPlayPoints(row.fairPlayPoints());
            p.setRank(row.rank());
            p.setStatus(row.status());
            playerRepository.save(p);
        }
    }

    /** Recompute and persist for every group. Called after every result submission. */
    @Transactional
    public void recomputeAll() {
        for (GroupTable group : groupRepository.findAllByOrderByOrderIdxAsc()) {
            apply(group.getId());
        }
    }

    // ---- ranking core ------------------------------------------------------

    private List<StandingRow> rankWithTiebreakers(List<Player> players, List<Outcome> completed) {
        Map<Long, Accumulator> accByPlayer = new HashMap<>();
        for (Player p : players) {
            accByPlayer.put(p.getId(), new Accumulator(p));
        }
        for (Outcome o : completed) {
            Accumulator a = accByPlayer.get(o.aId());
            Accumulator b = accByPlayer.get(o.bId());
            if (a == null || b == null) {
                continue;
            }
            a.played++;
            b.played++;
            a.gf += o.sa();
            a.ga += o.sb();
            b.gf += o.sb();
            b.ga += o.sa();
            a.yellow += o.yellowA();
            b.yellow += o.yellowB();
            a.red += o.redA();
            b.red += o.redB();
            if (o.sa() > o.sb()) {
                a.wins++;
                b.losses++;
                a.points += 3;
            } else if (o.sa() < o.sb()) {
                b.wins++;
                a.losses++;
                b.points += 3;
            } else {
                a.draws++;
                b.draws++;
                a.points++;
                b.points++;
            }
        }

        List<StandingRow> rows = new ArrayList<>();
        for (Accumulator acc : accByPlayer.values()) {
            rows.add(acc.toRow(0, PlayerStatus.NONE));
        }

        // Sort by base cascade (points → GD → GF), then refine ties with H2H.
        rows.sort(BASE_TIEBREAKER);
        return refineWithHeadToHead(rows, completed);
    }

    /**
     * Walk the base-sorted list, find runs tied on points/GD/GF,
     * and re-sort each tied run using head-to-head stats from the matches
     * among only those tied players.
     */
    private List<StandingRow> refineWithHeadToHead(List<StandingRow> baseSorted, List<Outcome> completed) {
        if (baseSorted.size() <= 1) {
            return baseSorted;
        }
        List<StandingRow> result = new ArrayList<>();
        int i = 0;
        while (i < baseSorted.size()) {
            int j = i + 1;
            while (j < baseSorted.size() && tied(baseSorted.get(i), baseSorted.get(j))) {
                j++;
            }
            if (j - i <= 1) {
                result.add(baseSorted.get(i));
                i++;
                continue;
            }
            List<StandingRow> tiedRun = new ArrayList<>(baseSorted.subList(i, j));
            Set<Long> tiedIds = tiedRun.stream()
                    .map(r -> r.player().getId())
                    .collect(Collectors.toSet());
            Map<Long, Accumulator> h2h = new HashMap<>();
            for (StandingRow r : tiedRun) {
                h2h.put(r.player().getId(), new Accumulator(r.player()));
            }
            for (Outcome o : completed) {
                if (!tiedIds.contains(o.aId()) || !tiedIds.contains(o.bId())) {
                    continue;
                }
                Accumulator a = h2h.get(o.aId());
                Accumulator b = h2h.get(o.bId());
                a.played++;
                b.played++;
                a.gf += o.sa();
                a.ga += o.sb();
                b.gf += o.sb();
                b.ga += o.sa();
                a.yellow += o.yellowA();
                b.yellow += o.yellowB();
                a.red += o.redA();
                b.red += o.redB();
                if (o.sa() > o.sb()) {
                    a.wins++;
                    a.points += 3;
                    b.losses++;
                } else if (o.sa() < o.sb()) {
                    b.wins++;
                    b.points += 3;
                    a.losses++;
                } else {
                    a.draws++;
                    b.draws++;
                    a.points++;
                    b.points++;
                }
            }
            final Map<Long, Accumulator> h2hFinal = h2h;
            tiedRun.sort((r1, r2) -> {
                int cmp = Integer.compare(
                        h2hFinal.get(r2.player().getId()).points,
                        h2hFinal.get(r1.player().getId()).points);
                if (cmp != 0) return cmp;
                cmp = Integer.compare(
                        h2hFinal.get(r2.player().getId()).gd(),
                        h2hFinal.get(r1.player().getId()).gd());
                if (cmp != 0) return cmp;
                cmp = Integer.compare(
                        h2hFinal.get(r2.player().getId()).gf,
                        h2hFinal.get(r1.player().getId()).gf);
                if (cmp != 0) return cmp;
                return r1.player().getName().compareToIgnoreCase(r2.player().getName());
            });
            result.addAll(tiedRun);
            i = j;
        }
        return result;
    }

    /** Two rows are tied if they share points, GD, and GF. */
    private boolean tied(StandingRow a, StandingRow b) {
        return a.points() == b.points()
                && a.gd() == b.gd()
                && a.gf() == b.gf();
    }

    // ---- qualification status ---------------------------------------------

    private Map<Long, PlayerStatus> computeStatuses(
            List<Player> players,
            List<Outcome> completed,
            List<Match> remaining,
            int qualifyingSpots,
            List<StandingRow> baseRanking
    ) {
        Map<Long, PlayerStatus> out = new HashMap<>();
        if (remaining.isEmpty()) {
            for (int i = 0; i < baseRanking.size(); i++) {
                StandingRow row = baseRanking.get(i);
                out.put(row.player().getId(),
                        i < qualifyingSpots ? PlayerStatus.SAFE : PlayerStatus.ELIMINATED);
            }
            return out;
        }
        if (remaining.size() > MAX_SIMULATION_BRANCHES) {
            for (StandingRow row : baseRanking) {
                out.put(row.player().getId(), PlayerStatus.IN_RACE);
            }
            return out;
        }
        Map<Long, Integer> safeCount = new HashMap<>();
        Map<Long, Integer> totalRuns = new HashMap<>();
        for (Player p : players) {
            safeCount.put(p.getId(), 0);
            totalRuns.put(p.getId(), 0);
        }
        // Convert remaining matches to (aId, bId) tuples we can synthesise outcomes for.
        List<RemainingMatch> pending = remaining.stream()
                .map(m -> new RemainingMatch(m.getPlayerAId(), m.getPlayerBId()))
                .toList();
        enumerateAndScore(completed, pending, players, qualifyingSpots, safeCount, totalRuns, 0);

        for (Player p : players) {
            int safe = safeCount.getOrDefault(p.getId(), 0);
            int runs = totalRuns.getOrDefault(p.getId(), 1);
            PlayerStatus status;
            if (safe == runs) {
                status = PlayerStatus.SAFE;
            } else if (safe == 0) {
                status = PlayerStatus.ELIMINATED;
            } else {
                status = PlayerStatus.IN_RACE;
            }
            out.put(p.getId(), status);
        }
        return out;
    }

    /**
     * Recursively walk every W/D/L outcome for each remaining match. At the leaf,
     * compute the final ranking and bump {@code safeCount}/{@code totalRuns} for
     * each player that ends up in the qualifying window.
     */
    private void enumerateAndScore(
            List<Outcome> completed,
            List<RemainingMatch> remaining,
            List<Player> players,
            int qualifyingSpots,
            Map<Long, Integer> safeCount,
            Map<Long, Integer> totalRuns,
            int idx
    ) {
        if (idx == remaining.size()) {
            List<StandingRow> finalRanking = rankWithTiebreakers(players, completed);
            for (int i = 0; i < finalRanking.size(); i++) {
                Long pid = finalRanking.get(i).player().getId();
                totalRuns.merge(pid, 1, Integer::sum);
                if (i < qualifyingSpots) {
                    safeCount.merge(pid, 1, Integer::sum);
                }
            }
            return;
        }
        RemainingMatch m = remaining.get(idx);
        // Three synthetic outcomes, each appended to the completed list.
        // Card counts are zeroed — the simulator only cares about W/D/L outcomes
        // for qualifying-status enumeration, not discipline tallies.
        // A wins 1-0.
        completed.add(new Outcome(m.aId(), m.bId(), 1, 0, 0, 0, 0, 0));
        enumerateAndScore(completed, remaining, players, qualifyingSpots, safeCount, totalRuns, idx + 1);
        completed.remove(completed.size() - 1);
        // Draw 1-1.
        completed.add(new Outcome(m.aId(), m.bId(), 1, 1, 0, 0, 0, 0));
        enumerateAndScore(completed, remaining, players, qualifyingSpots, safeCount, totalRuns, idx + 1);
        completed.remove(completed.size() - 1);
        // B wins 0-1.
        completed.add(new Outcome(m.aId(), m.bId(), 0, 1, 0, 0, 0, 0));
        enumerateAndScore(completed, remaining, players, qualifyingSpots, safeCount, totalRuns, idx + 1);
        completed.remove(completed.size() - 1);
    }

    private List<StandingRow> assignRankAndStatus(
            List<StandingRow> ranked,
            Map<Long, PlayerStatus> statusByPlayer
    ) {
        List<StandingRow> out = new ArrayList<>(ranked.size());
        for (int i = 0; i < ranked.size(); i++) {
            StandingRow row = ranked.get(i);
            PlayerStatus status = statusByPlayer.getOrDefault(row.player().getId(), PlayerStatus.NONE);
            out.add(new StandingRow(
                    row.player(),
                    row.played(),
                    row.wins(),
                    row.draws(),
                    row.losses(),
                    row.gf(),
                    row.ga(),
                    row.gd(),
                    row.points(),
                    row.yellowCards(),
                    row.redCards(),
                    row.fairPlayPoints(),
                    i + 1,
                    status
            ));
        }
        return out;
    }

    // ---- helpers -----------------------------------------------------------

    /**
     * Sort by points desc → GD desc → GF desc → name asc. Used as the base cascade before H2H.
     *
     * <p>Note: each descending key is wrapped in its own {@link Comparator#reversed()}
     * chain — calling {@code .reversed()} after {@code .thenComparingInt(...)} would
     * invert the entire comparator built up to that point, not just the last key.
     */
    private static final Comparator<StandingRow> BASE_TIEBREAKER =
            Comparator.comparingInt((StandingRow r) -> r.points()).reversed()
                    .thenComparing(Comparator.comparingInt(StandingRow::gd).reversed())
                    .thenComparing(Comparator.comparingInt(StandingRow::gf).reversed())
                    .thenComparing(row -> row.player().getName().toLowerCase());

    /** Immutable snapshot of a completed match — keeps the simulator out of JPA. */
    private record Outcome(Long aId, Long bId, int sa, int sb, int yellowA, int yellowB, int redA, int redB) {
        static Outcome from(Match m) {
            return new Outcome(
                    m.getPlayerAId(),
                    m.getPlayerBId(),
                    m.getScoreA() == null ? 0 : m.getScoreA(),
                    m.getScoreB() == null ? 0 : m.getScoreB(),
                    m.getYellowA(),
                    m.getYellowB(),
                    m.getRedA(),
                    m.getRedB());
        }
    }

    /** Lightweight pair (aId, bId) of a remaining match — used by the simulator. */
    private record RemainingMatch(Long aId, Long bId) {
    }

    /** Mutable accumulator used while folding match outcomes. */
    private static final class Accumulator {
        final Player player;
        int played;
        int wins;
        int draws;
        int losses;
        int gf;
        int ga;
        int points;
        int yellow;
        int red;

        Accumulator(Player player) {
            this.player = player;
        }

        int gd() {
            return gf - ga;
        }

        int fairPlay() {
            return yellow + 2 * red;
        }

        StandingRow toRow(int rank, PlayerStatus status) {
            return new StandingRow(
                    player, played, wins, draws, losses, gf, ga, gd(), points,
                    yellow, red, fairPlay(), rank, status);
        }
    }
}
