package com.exabyting.esports.standings;

import com.exabyting.esports.group.GroupRepository;
import com.exabyting.esports.group.GroupTable;
import com.exabyting.esports.match.Match;
import com.exabyting.esports.match.MatchRepository;
import com.exabyting.esports.match.MatchStatus;
import com.exabyting.esports.match.Stage;
import com.exabyting.esports.player.Player;
import com.exabyting.esports.player.PlayerRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Head-to-head mini-league computation, surfaced as a debug endpoint so admins
 * can see why a tied group ranked the way it did.
 *
 * <p>For a given set of group IDs, finds players tied on points/GD/GF in their
 * group's overall standings, then recomputes standings from only the matches
 * among those tied players. Returns the per-group mini-league so it's
 * auditable.
 */
@Service
public class HeadToHeadService {

    private final StandingsService standingsService;
    private final PlayerRepository playerRepository;
    private final MatchRepository matchRepository;
    private final GroupRepository groupRepository;

    public HeadToHeadService(
            StandingsService standingsService,
            PlayerRepository playerRepository,
            MatchRepository matchRepository,
            GroupRepository groupRepository
    ) {
        this.standingsService = standingsService;
        this.playerRepository = playerRepository;
        this.matchRepository = matchRepository;
        this.groupRepository = groupRepository;
    }

    /**
     * For each requested group (default: all), compute the head-to-head mini-league
     * among the players tied on the same (points, GD, GF) tier.
     */
    @Transactional(readOnly = true)
    public Map<Long, List<H2HTier>> computeForGroups(List<Long> groupIds) {
        List<Long> targets = groupIds == null || groupIds.isEmpty()
                ? groupRepository.findAllByOrderByOrderIdxAsc().stream().map(GroupTable::getId).toList()
                : groupIds;
        Map<Long, List<H2HTier>> out = new java.util.LinkedHashMap<>();
        for (Long id : targets) {
            out.put(id, computeForGroup(id));
        }
        return out;
    }

    private List<H2HTier> computeForGroup(Long groupId) {
        List<StandingRow> standings = standingsService.computeForGroup(groupId);
        List<List<StandingRow>> tiers = groupByTie(standings);
        List<H2HTier> out = new ArrayList<>();
        for (List<StandingRow> tier : tiers) {
            if (tier.size() <= 1) {
                continue;
            }
            Set<Long> tiedIds = new java.util.HashSet<>();
            tier.forEach(r -> tiedIds.add(r.player().getId()));
            List<Match> completed = matchRepository.findByGroupIdOrderByScheduledAtAsc(groupId).stream()
                    .filter(m -> m.getStage() == Stage.GROUP)
                    .filter(m -> m.getStatus() == MatchStatus.COMPLETED)
                    .filter(m -> tiedIds.contains(m.getPlayerAId())
                            && tiedIds.contains(m.getPlayerBId()))
                    .toList();
            Map<Long, Acc> fold = new HashMap<>();
            tier.forEach(r -> fold.put(r.player().getId(), new Acc(r.player())));
            for (Match m : completed) {
                Integer sa = m.getScoreA();
                Integer sb = m.getScoreB();
                if (sa == null || sb == null) {
                    continue;
                }
                Acc a = fold.get(m.getPlayerAId());
                Acc b = fold.get(m.getPlayerBId());
                a.played++;
                b.played++;
                a.gf += sa;
                a.ga += sb;
                b.gf += sb;
                b.ga += sa;
                if (sa > sb) {
                    a.wins++;
                    b.losses++;
                    a.points += 3;
                } else if (sa < sb) {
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
            for (Acc acc : fold.values()) {
                rows.add(acc.toRow());
            }
            rows.sort((x, y) -> {
                int cmp = Integer.compare(y.points(), x.points());
                if (cmp != 0) return cmp;
                cmp = Integer.compare(y.gd(), x.gd());
                if (cmp != 0) return cmp;
                cmp = Integer.compare(y.gf(), x.gf());
                if (cmp != 0) return cmp;
                return x.player().getName().compareToIgnoreCase(y.player().getName());
            });
            for (int i = 0; i < rows.size(); i++) {
                rows.set(i, withRank(rows.get(i), i + 1));
            }
            out.add(new H2HTier(tier.get(0).points(), tier.get(0).gd(), tier.get(0).gf(), rows));
        }
        return out;
    }

    private List<List<StandingRow>> groupByTie(List<StandingRow> rows) {
        List<List<StandingRow>> out = new ArrayList<>();
        List<StandingRow> current = new ArrayList<>();
        for (StandingRow row : rows) {
            if (current.isEmpty() || tied(current.get(current.size() - 1), row)) {
                current.add(row);
            } else {
                out.add(current);
                current = new ArrayList<>();
                current.add(row);
            }
        }
        if (!current.isEmpty()) {
            out.add(current);
        }
        return out;
    }

    private boolean tied(StandingRow a, StandingRow b) {
        return a.points() == b.points() && a.gd() == b.gd() && a.gf() == b.gf();
    }

    private StandingRow withRank(StandingRow r, int rank) {
        return new StandingRow(
                r.player(), r.played(), r.wins(), r.draws(), r.losses(),
                r.gf(), r.ga(), r.gd(), r.points(),
                r.yellowCards(), r.redCards(), r.fairPlayPoints(),
                rank, r.status());
    }

    /** One tier of the head-to-head mini-league. */
    public record H2HTier(
            int tiedOnPoints,
            int tiedOnGd,
            int tiedOnGf,
            List<StandingRow> rows
    ) {
    }

    private static final class Acc {
        final Player player;
        int played;
        int wins;
        int draws;
        int losses;
        int gf;
        int ga;
        int points;

        Acc(Player player) {
            this.player = player;
        }

        int gd() {
            return gf - ga;
        }

        StandingRow toRow() {
            return new StandingRow(
                    player, played, wins, draws, losses, gf, ga, gd(), points,
                    0, 0, 0, 0, null);
        }
    }
}
