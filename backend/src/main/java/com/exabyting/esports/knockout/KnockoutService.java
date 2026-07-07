package com.exabyting.esports.knockout;

import com.exabyting.esports.common.NotFoundException;
import com.exabyting.esports.group.GroupRepository;
import com.exabyting.esports.group.GroupTable;
import com.exabyting.esports.match.Match;
import com.exabyting.esports.match.MatchDtoMapper;
import com.exabyting.esports.match.MatchRepository;
import com.exabyting.esports.match.MatchStatus;
import com.exabyting.esports.match.Stage;
import com.exabyting.esports.player.Player;
import com.exabyting.esports.player.PlayerRepository;
import com.exabyting.esports.standings.StandingRow;
import com.exabyting.esports.standings.StandingsService;
import com.exabyting.esports.tournament.Tournament;
import com.exabyting.esports.tournament.TournamentRepository;
import com.exabyting.esports.tournament.TournamentStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Knockout bracket generator + auto-advancement.
 *
 * <p>The 4 quarterfinals are seeded from group standings. The pairings are
 * supplied by the admin via {@link BracketSeedDto} (e.g. {@code A1} = winner
 * of group A, {@code D2} = runner-up of group D). The default cross-pool
 * pattern ({@code A1vD2, B1vC2, C1vB2, D1vA2}) is supplied by the frontend
 * when the admin doesn't customize anything.
 *
 * <p>The SF/FINAL/THIRD_PLACE matches are pre-created with null players. As
 * each round completes, {@link #onMatchCompleted(Long)} fills the next round
 * in; when the FINAL completes, the tournament champion is set.
 *
 * <p>Match identity within the bracket is positional — we sort by {@code id}
 * (insertion order). A more robust scheme would store a slot index in a
 * dedicated column, but that's a schema migration and the order-of-insertion
 * invariant is sufficient for a single-elimination tree.
 */
@Service
public class KnockoutService {

    /** Group order used for QF seeding. Must match the 4-group config from the PRD. */
    private static final String[] SEED_ORDER = {"A", "B", "C", "D"};
    private static final int QF_COUNT = 4;
    private static final int SF_COUNT = 2;

    private final MatchRepository matchRepository;
    private final GroupRepository groupRepository;
    private final PlayerRepository playerRepository;
    private final StandingsService standingsService;
    private final TournamentRepository tournamentRepository;
    private final MatchDtoMapper matchDtoMapper;

    public KnockoutService(
            MatchRepository matchRepository,
            GroupRepository groupRepository,
            PlayerRepository playerRepository,
            StandingsService standingsService,
            TournamentRepository tournamentRepository,
            MatchDtoMapper matchDtoMapper
    ) {
        this.matchRepository = matchRepository;
        this.groupRepository = groupRepository;
        this.playerRepository = playerRepository;
        this.standingsService = standingsService;
        this.tournamentRepository = tournamentRepository;
        this.matchDtoMapper = matchDtoMapper;
    }

    // ---- generation --------------------------------------------------------

    /**
     * Build the bracket: 4 seeded QFs + 2 placeholder SFs + FINAL + THIRD_PLACE.
     *
     * <p>Refuses to run twice — call {@link #resetBracket()} first if regeneration
     * is needed. Locks the tournament to {@link Stage_#KNOCKOUT}.
     *
     * @param seedDto admin-chosen QF pairings (e.g. {@code A1} vs {@code D2}).
     *                Must contain exactly four {@link BracketSeedDto.SeedPair}s
     *                with eight unique slot strings.
     */
    @Transactional
    public BracketDto generateBracket(BracketSeedDto seedDto) {
        if (hasGeneratedBracket()) {
            throw new IllegalStateException("Knockout bracket already generated — reset first");
        }
        List<GroupTable> groups = groupRepository.findAllByOrderByOrderIdxAsc();
        if (groups.size() < QF_COUNT) {
            throw new IllegalStateException(
                    "Need " + QF_COUNT + " groups for the bracket, found " + groups.size());
        }
        Map<String, List<StandingRow>> standingsByLetter = loadStandingsByGroupLetter(groups);
        // Resolve each admin-specified QF pair to actual player ids.
        List<BracketSeedDto.SeedPair> pairs = seedDto.quarterfinals();
        Set<String> seen = new HashSet<>();
        List<Match> qfMatches = new ArrayList<>();
        for (BracketSeedDto.SeedPair pair : pairs) {
            long aId = seedBySlot(standingsByLetter, pair.a());
            long bId = seedBySlot(standingsByLetter, pair.b());
            if (!seen.add(pair.a())) {
                throw new IllegalArgumentException("Duplicate QF seed: " + pair.a());
            }
            if (!seen.add(pair.b())) {
                throw new IllegalArgumentException("Duplicate QF seed: " + pair.b());
            }
            qfMatches.add(createMatch(Stage.QUARTERFINAL, aId, bId));
        }
        // Pre-create SFs (players null) — filled when QFs complete.
        List<Match> sfMatches = new ArrayList<>();
        for (int i = 0; i < SF_COUNT; i++) {
            sfMatches.add(createMatch(Stage.SEMIFINAL, null, null));
        }
        Match finalMatch = createMatch(Stage.FINAL, null, null);
        Match thirdPlace = createMatch(Stage.THIRD_PLACE, null, null);

        // Lock the tournament into KNOCKOUT.
        tournamentRepository.findFirstByStatus(TournamentStatus.ACTIVE)
                .ifPresent(this::lockKnockoutStage);

        return toBracketDto(true, qfMatches, sfMatches, thirdPlace, finalMatch, null);
    }

    /** Clear every knockout match — used by tournament reset / regen flow. */
    @Transactional
    public int resetBracket() {
        List<Match> knockoutMatches = matchRepository.findAll().stream()
                .filter(m -> m.getStage() != Stage.GROUP)
                .toList();
        knockoutMatches.forEach(matchRepository::delete);
        return knockoutMatches.size();
    }

    // ---- advancement -------------------------------------------------------

    /**
     * Called by {@code ResultService} after each knockout match is completed.
     * Idempotent: re-runs forward propagation if a slot is already filled.
     */
    @Transactional
    public void onMatchCompleted(Long matchId) {
        Match completed = matchRepository.findById(matchId)
                .orElseThrow(() -> new NotFoundException("Match", matchId));
        if (completed.getStatus() != MatchStatus.COMPLETED) {
            return;
        }
        switch (completed.getStage()) {
            case QUARTERFINAL -> maybeAdvanceFromQuarterfinals();
            case SEMIFINAL -> maybeAdvanceFromSemifinals();
            case FINAL -> onFinalCompleted(completed);
            case THIRD_PLACE -> { /* no-op — third place has no downstream */ }
            default -> { /* GROUP handled elsewhere */ }
        }
    }

    // ---- read --------------------------------------------------------------

    @Transactional(readOnly = true)
    public BracketDto getBracket() {
        List<Match> qf = matchesOfStage(Stage.QUARTERFINAL);

        List<Match> sf = matchesOfStage(Stage.SEMIFINAL);
        Match finalMatch = firstMatchOfStage(Stage.FINAL);
        Match thirdPlace = firstMatchOfStage(Stage.THIRD_PLACE);
        BracketDto.ChampionDto champion = resolveChampion();

        boolean generated = !qf.isEmpty() || !sf.isEmpty() || finalMatch != null || thirdPlace != null;
        return toBracketDto(generated, qf, sf, thirdPlace, finalMatch, champion);
    }

    // ---- internals ---------------------------------------------------------

    private boolean hasGeneratedBracket() {
        return matchRepository.findAll().stream().anyMatch(m -> m.getStage() != Stage.GROUP);
    }

    private void lockKnockoutStage(Tournament tournament) {
        if (tournament.getCurrentStage() == com.exabyting.esports.tournament.Stage.GROUP_STAGE
                || tournament.getCurrentStage() == com.exabyting.esports.tournament.Stage.KNOCKOUT) {
            tournament.setCurrentStage(com.exabyting.esports.tournament.Stage.KNOCKOUT);
        }
    }

    private Map<String, List<StandingRow>> loadStandingsByGroupLetter(List<GroupTable> groups) {
        Map<String, List<StandingRow>> out = new HashMap<>();
        for (int i = 0; i < Math.min(groups.size(), SEED_ORDER.length); i++) {
            List<StandingRow> rows = standingsService.computeForGroup(groups.get(i).getId());
            out.put(SEED_ORDER[i], rows);
        }
        return out;
    }

    /** Resolve the {@code pos}-th finisher (1-indexed) of the named group; null if none. */
    private long seed(Map<String, List<StandingRow>> standingsByLetter, String groupLetter, int pos) {
        List<StandingRow> rows = standingsByLetter.get(groupLetter);
        if (rows == null || rows.size() < pos) {
            throw new IllegalStateException(
                    "Cannot seed " + groupLetter + pos + " — group missing or too small");
        }
        return rows.get(pos - 1).player().getId();
    }

    /**
     * Parse a slot code like {@code "A1"} into group letter + finisher position
     * and delegate to {@link #seed}. Throws {@link IllegalArgumentException}
     * for malformed codes (anything not {@code [A-D][1-2]}); the global handler
     * surfaces these as 400s.
     */
    private long seedBySlot(Map<String, List<StandingRow>> standingsByLetter, String slot) {
        if (slot == null || slot.length() != 2) {
            throw new IllegalArgumentException("Invalid seed slot: '" + slot + "' (expected like A1, B2)");
        }
        String letter = slot.substring(0, 1);
        int pos;
        try {
            pos = Integer.parseInt(slot.substring(1));
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException("Invalid seed slot: '" + slot + "' (expected like A1, B2)");
        }
        boolean letterOk = false;
        for (String s : SEED_ORDER) {
            if (s.equals(letter)) {
                letterOk = true;
                break;
            }
        }
        if (!letterOk || pos < 1 || pos > 2) {
            throw new IllegalArgumentException("Invalid seed slot: '" + slot + "' (expected like A1, B2)");
        }
        return seed(standingsByLetter, letter, pos);
    }

    private Match createMatch(Stage stage, Long aId, Long bId) {
        Match m = new Match();
        m.setStage(stage);
        m.setGroupId(null);
        m.setPlayerAId(aId);
        m.setPlayerBId(bId);
        m.setScoreA(null);
        m.setScoreB(null);
        m.setWinnerId(null);
        m.setStatus(MatchStatus.UPCOMING);
        m.setScheduledAt(null);
        m.setWeek(null);
        m.setDay(null);
        // Global max (not per-stage) so knockout matches get sequential orders
        // that follow group matches and read QF1..QF4, SF1..SF2, FINAL, 3RD
        // when sorted by displayOrder.
        m.setDisplayOrder(matchRepository.findMaxDisplayOrder().orElse(-1) + 1);
        return matchRepository.save(m);
    }

    private List<Match> matchesOfStage(Stage stage) {
        List<Match> out = new ArrayList<>();
        for (MatchStatus s : MatchStatus.values()) {
            out.addAll(matchRepository.findByStageAndStatus(stage, s));
        }
        out.sort(Comparator.comparing(Match::getId));
        return out;
    }

    private Match firstMatchOfStage(Stage stage) {
        return matchesOfStage(stage).stream().findFirst().orElse(null);
    }

    private void maybeAdvanceFromQuarterfinals() {
        List<Match> qfs = matchesOfStage(Stage.QUARTERFINAL);
        if (qfs.size() != QF_COUNT) {
            return;
        }
        if (qfs.stream().anyMatch(m -> m.getStatus() != MatchStatus.COMPLETED)) {
            return; // some QFs still to play
        }
        List<Match> sfs = matchesOfStage(Stage.SEMIFINAL);
        if (sfs.size() != SF_COUNT) {
            return;
        }
        Match sf1 = sfs.get(0);
        Match sf2 = sfs.get(1);
        sf1.setPlayerAId(qfs.get(0).getWinnerId());
        sf1.setPlayerBId(qfs.get(1).getWinnerId());
        sf2.setPlayerAId(qfs.get(2).getWinnerId());
        sf2.setPlayerBId(qfs.get(3).getWinnerId());
        matchRepository.save(sf1);
        matchRepository.save(sf2);
    }

    private void maybeAdvanceFromSemifinals() {
        List<Match> sfs = matchesOfStage(Stage.SEMIFINAL);
        if (sfs.size() != SF_COUNT) {
            return;
        }
        if (sfs.stream().anyMatch(m -> m.getStatus() != MatchStatus.COMPLETED)) {
            return;
        }
        Match sf1 = sfs.get(0);
        Match sf2 = sfs.get(1);
        Match finalMatch = firstMatchOfStage(Stage.FINAL);
        Match thirdPlace = firstMatchOfStage(Stage.THIRD_PLACE);
        if (finalMatch != null
                && finalMatch.getPlayerAId() == null
                && finalMatch.getPlayerBId() == null) {
            finalMatch.setPlayerAId(sf1.getWinnerId());
            finalMatch.setPlayerBId(sf2.getWinnerId());
            matchRepository.save(finalMatch);
        }
        if (thirdPlace != null
                && thirdPlace.getPlayerAId() == null
                && thirdPlace.getPlayerBId() == null) {
            // Loser = the SF participant who didn't win.
            Long sf1Loser = loserOf(sf1);
            Long sf2Loser = loserOf(sf2);
            thirdPlace.setPlayerAId(sf1Loser);
            thirdPlace.setPlayerBId(sf2Loser);
            matchRepository.save(thirdPlace);
        }
    }

    /**
     * In knockout play, draws aren't allowed — the migration guarantees a winner.
     * The loser is the non-winner among A/B.
     */
    private Long loserOf(Match m) {
        Long w = m.getWinnerId();
        if (w == null) {
            throw new IllegalStateException(
                    "Knockout match " + m.getId() + " is COMPLETED but has no winner");
        }
        return w.equals(m.getPlayerAId()) ? m.getPlayerBId() : m.getPlayerAId();
    }

    private void onFinalCompleted(Match finalMatch) {
        if (finalMatch.getWinnerId() == null) {
            throw new IllegalStateException(
                    "Final " + finalMatch.getId() + " is COMPLETED but has no winner");
        }
        tournamentRepository.findFirstByStatus(TournamentStatus.ACTIVE).ifPresent(t -> {
            t.setStatus(TournamentStatus.COMPLETED);
            t.setCurrentStage(com.exabyting.esports.tournament.Stage.COMPLETED);
            t.setEndedAt(Instant.now());
            t.setChampionPlayerId(finalMatch.getWinnerId());
            tournamentRepository.save(t);
        });
    }

    private BracketDto.ChampionDto resolveChampion() {
        return tournamentRepository.findFirstByStatus(TournamentStatus.COMPLETED)
                .map(Tournament::getChampionPlayerId)
                .map(pid -> playerRepository.findById(pid).orElse(null))
                .map(p -> new BracketDto.ChampionDto(p.getId(), p.getName(), p.getAvatarUrl()))
                .orElse(null);
    }

    private BracketDto toBracketDto(
            boolean generated,
            List<Match> qfs,
            List<Match> sfs,
            Match thirdPlace,
            Match finalMatch,
            BracketDto.ChampionDto champion
    ) {
        return new BracketDto(
                generated,
                qfs.stream().map(this::toDto).toList(),
                sfs.stream().map(this::toDto).toList(),
                thirdPlace == null ? null : toDto(thirdPlace),
                finalMatch == null ? null : toDto(finalMatch),
                champion
        );
    }

    private com.exabyting.esports.match.dto.MatchDto toDto(Match m) {
        return matchDtoMapper.toListDto(m);
    }
}
