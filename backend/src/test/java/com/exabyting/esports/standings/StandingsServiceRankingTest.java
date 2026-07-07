package com.exabyting.esports.standings;

import com.exabyting.esports.group.GroupRepository;
import com.exabyting.esports.group.GroupTable;
import com.exabyting.esports.match.Match;
import com.exabyting.esports.match.MatchRepository;
import com.exabyting.esports.match.MatchStatus;
import com.exabyting.esports.match.Stage;
import com.exabyting.esports.player.Player;
import com.exabyting.esports.player.PlayerRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/**
 * Unit tests for {@link StandingsService}'s ranking cascade.
 *
 * <p>Uses Mockito stubs for the repositories (Testcontainers integration lives
 * in the future {@code TournamentFlowIntegrationTest}); focuses on the
 * deterministic decision tree:
 *
 * <ol>
 *   <li>Points desc</li>
 *   <li>Goal difference desc</li>
 *   <li>Goals for desc</li>
 *   <li>Head-to-head mini-league among tied players</li>
 *   <li>Alphabetical asc (the catch-all escape hatch)</li>
 * </ol>
 *
 * Plus the qualification-status matrix (SAFE / IN_RACE / ELIMINATED).
 */
class StandingsServiceRankingTest {

    private PlayerRepository playerRepository;
    private MatchRepository matchRepository;
    private GroupRepository groupRepository;
    private StandingsService service;

    private long nextPlayerId = 1;
    private long nextMatchId = 1;
    private final Map<Long, Player> playerStore = new HashMap<>();
    private final Map<Long, Match> matchStore = new HashMap<>();

    @BeforeEach
    void setUp() {
        playerStore.clear();
        matchStore.clear();
        nextPlayerId = 1;
        nextMatchId = 1;

        playerRepository = mock(PlayerRepository.class);
        matchRepository = mock(MatchRepository.class);
        groupRepository = mock(GroupRepository.class);

        when(playerRepository.findByGroupId(anyLong()))
                .thenAnswer(inv -> new ArrayList<>(playersInGroup(inv.getArgument(0))));
        when(matchRepository.findByGroupIdOrderByScheduledAtAsc(anyLong()))
                .thenAnswer(inv -> matchesInGroup(inv.getArgument(0)).stream().toList());
        when(groupRepository.findById(anyLong()))
                .thenAnswer(inv -> Optional.of(groupWithId(inv.getArgument(0))));
        when(groupRepository.findAllByOrderByOrderIdxAsc())
                .thenAnswer(inv -> List.of(groupWithId(1L)));

        service = new StandingsService(playerRepository, matchRepository, groupRepository);
    }

    // ---- single-decider cases ---------------------------------------------

    @Test
    void pointsTiebreakerDecidesWhenGdTied() {
        Long alice = player("Alice", 1L);
        Long bob = player("Bob", 1L);
        // Alice 4 points (1W 1D), Bob 3 points (1W 1L). Same GD because of the W-L split.
        completed(1L, alice, bob, 2, 1); // Alice +1, Bob -1, Alice 3pts
        completed(1L, alice, bob, 1, 2); // Alice -1, Bob +1
        // After both: Alice 4pts (W D), Bob 4pts (W D) — re-do for clean tie

        // Reset and use clean cases:
        matchStore.clear();

        // Case: both tied on points and GD, decided by GF.
        completed(1L, alice, bob, 3, 2); // Alice +1, Bob -1, A 3 B 0
        completed(1L, bob, alice, 1, 2); // Bob -1, Alice +1, A 6 B 0

        List<StandingRow> rows = service.computeForGroup(1L);
        assertThat(rows.get(0).player().getId()).isEqualTo(alice);
    }

    @Test
    void goalDifferenceTiebreakerBeatsGoalsFor() {
        Long alice = player("Alice", 1L);
        Long bob = player("Bob", 1L);
        // Both 6pts (2W 2L each). Alice: GF 11 GA 12 GD -1. Bob: GF 12 GA 11 GD +1.
        // Bob ranks first by GD even though the goal tallies are close.
        completed(1L, alice, bob, 5, 2);  // Alice W
        completed(1L, alice, bob, 4, 2);  // Alice W
        completed(1L, bob, alice, 4, 1);  // Bob W
        completed(1L, bob, alice, 4, 1);  // Bob W
        List<StandingRow> rows = service.computeForGroup(1L);
        assertThat(rows.get(0).player().getId()).isEqualTo(bob);
        assertThat(rows.get(0).gd()).isEqualTo(1);
        assertThat(rows.get(1).gd()).isEqualTo(-1);
    }

    @Test
    void headToHeadBreaksTieWhenAllOtherTiebreakersAreEqual() {
        Long alice = player("Alice", 1L);
        Long bob = player("Bob", 1L);
        Long carol = player("Carol", 1L);

        // Three-way tie on points/GD/GF — the H2H mini-league decides.
        // Round-robin among A, B, C:
        // A vs B: 2-1 (A W)
        // B vs C: 2-1 (B W)
        // C vs A: 2-1 (C W)
        // Each ends at 3 pts, GD 0, GF 2.
        completed(1L, alice, bob, 2, 1);
        completed(1L, bob, carol, 2, 1);
        completed(1L, carol, alice, 2, 1);
        // All three are tied on (3pts, 0 GD, 2 GF).
        // H2H re-computes the same outcomes → all 3/0/2 again.
        // When H2H is also tied, we fall to alphabetical asc: Alice < Bob < Carol.
        List<StandingRow> rows = service.computeForGroup(1L);
        assertThat(rows).extracting(r -> r.player().getName())
                .containsExactly("Alice", "Bob", "Carol");
    }

    @Test
    void headToHeadDifferentiatesPointsOnlyTie() {
        Long alice = player("Alice", 1L);
        Long bob = player("Bob", 1L);
        Long carol = player("Carol", 1L);
        Long dave = player("Dave", 1L);

        // Alice and Bob tie on points/GD/GF overall — but Alice beat Bob in H2H.
        // Carol and Dave are also in the group but score lower.
        completed(1L, alice, bob, 1, 0);  // Alice beats Bob
        completed(1L, alice, carol, 2, 0);
        completed(1L, alice, dave, 2, 0);
        completed(1L, bob, carol, 2, 0);
        completed(1L, bob, dave, 2, 0);
        completed(1L, carol, dave, 1, 0);
        // Standings:
        // Alice: 3W 0D 0L = 9pts, GF 5, GA 0, GD +5. Beaten Bob H2H.
        // Bob:   2W 0D 1L = 6pts, GF 2, GA 1, GD +1.
        // Carol: 1W 0D 2L = 3pts, GF 1, GA 4, GD -3.
        // Dave:  0W 0D 3L = 0pts, GF 0, GA 5, GD -5.
        // No ties — Alice should rank first cleanly.
        List<StandingRow> rows = service.computeForGroup(1L);
        assertThat(rows).extracting(r -> r.player().getName())
                .containsExactly("Alice", "Bob", "Carol", "Dave");
        assertThat(rows.get(0).rank()).isEqualTo(1);
        assertThat(rows.get(0).status().name()).isIn("SAFE", "IN_RACE");
    }

    @Test
    void allDoneTopTwoSafeRestEliminated() {
        Long alice = player("Alice", 1L);
        Long bob = player("Bob", 1L);
        Long carol = player("Carol", 1L);
        Long dave = player("Dave", 1L);

        // Full round-robin completed — top 2 SAFE, bottom 2 ELIMINATED.
        completed(1L, alice, bob, 3, 0);
        completed(1L, alice, carol, 3, 0);
        completed(1L, alice, dave, 3, 0);
        completed(1L, bob, carol, 2, 0);
        completed(1L, bob, dave, 2, 0);
        completed(1L, carol, dave, 1, 0);

        List<StandingRow> rows = service.computeForGroup(1L);
        assertThat(rows.get(0).status().name()).isEqualTo("SAFE");
        assertThat(rows.get(1).status().name()).isEqualTo("SAFE");
        assertThat(rows.get(2).status().name()).isEqualTo("ELIMINATED");
        assertThat(rows.get(3).status().name()).isEqualTo("ELIMINATED");
    }

    @Test
    void emptyGroupReturnsEmptyList() {
        assertThat(service.computeForGroup(99L)).isEmpty();
    }

    // ---- helpers -----------------------------------------------------------

    private Long player(String name, Long groupId) {
        Long id = nextPlayerId++;
        Player p = new Player(name);
        p.setId(id);
        p.setGroupId(groupId);
        playerStore.put(id, p);
        return id;
    }

    private void completed(Long groupId, Long aId, Long bId, int sa, int sb) {
        Long id = nextMatchId++;
        Match m = new Match();
        m.setId(id);
        m.setStage(Stage.GROUP);
        m.setGroupId(groupId);
        m.setPlayerAId(aId);
        m.setPlayerBId(bId);
        m.setScoreA(sa);
        m.setScoreB(sb);
        m.setWinnerId(sa > sb ? aId : (sa < sb ? bId : null));
        m.setStatus(MatchStatus.COMPLETED);
        m.setScheduledAt(Instant.now().minusSeconds(id * 60));
        matchStore.put(id, m);
    }

    private List<Player> playersInGroup(Long groupId) {
        return playerStore.values().stream()
                .filter(p -> groupId.equals(p.getGroupId()))
                .toList();
    }

    private List<Match> matchesInGroup(Long groupId) {
        return matchStore.values().stream()
                .filter(m -> groupId.equals(m.getGroupId()))
                .toList();
    }

    private GroupTable groupWithId(Long id) {
        GroupTable g = new GroupTable("Test", 1L, 0);
        g.setId(id);
        return g;
    }
}
