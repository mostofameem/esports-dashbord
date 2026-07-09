package com.exabyting.esports.fixture;

import com.exabyting.esports.common.NotFoundException;
import com.exabyting.esports.fixture.dto.FixtureConfigDto;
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

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;

/**
 * Round-robin fixture generator using the <em>circle method</em>.
 *
 * <p>For {@code n} players in a group, generates {@code n × (n-1) / 2} matches
 * (one round-robin double for odd-count groups handled by a bye round).
 *
 * <p>Match scheduling follows {@link FixtureConfigDto}: cycle the time slots,
 * advancing to the next match day after {@code matchesPerDay} slots, advancing
 * to the next week after {@code daysPerWeek} days.
 *
 * <p>Refuses to regenerate a group's fixtures if any matches already exist
 * with status {@code COMPLETED} or {@code LIVE} — partial regeneration would
 * silently destroy score data. Callers must clear results first.
 */
@Service
public class FixtureService {

    private static final String RESOURCE_GROUP = "Group";

    private final MatchRepository matchRepository;
    private final GroupRepository groupRepository;
    private final PlayerRepository playerRepository;

    public FixtureService(
            MatchRepository matchRepository,
            GroupRepository groupRepository,
            PlayerRepository playerRepository
    ) {
        this.matchRepository = matchRepository;
        this.groupRepository = groupRepository;
        this.playerRepository = playerRepository;
    }

    /** Generate round-robin fixtures for one group. Returns the new matches (unsaved-completed). */
    @Transactional
    public List<Match> generateGroupFixtures(Long groupId, FixtureConfigDto config) {
        GroupTable group = groupRepository.findById(groupId)
                .orElseThrow(() -> new NotFoundException(RESOURCE_GROUP, groupId));
        List<Player> players = playerRepository.findByGroupId(groupId);
        if (players.size() < 2) {
            throw new IllegalStateException(
                    "Group " + groupId + " has fewer than 2 players — cannot generate fixtures");
        }
        refuseIfCompletedMatches(groupId);

        // Wipe existing UPCOMING matches for this group stage — we regenerate from scratch.
        matchRepository.findByGroupIdOrderByScheduledAtAsc(groupId).stream()
                .filter(m -> m.getStage() == Stage.GROUP)
                .filter(m -> m.getStatus() == MatchStatus.UPCOMING)
                .forEach(matchRepository::delete);

        List<long[]> pairings = circleMethodPairings(players);
        Scheduler scheduler = new Scheduler(config);

        // Continue from the highest existing GROUP display_order so multi-group
        // generation doesn't collide across groups. The wipe above only cleared
        // this group's UPCOMING matches; other groups' matches survive.
        int nextOrder = matchRepository.findMaxDisplayOrderByStage(Stage.GROUP).orElse(-1) + 1;

        List<Match> created = new ArrayList<>(pairings.size());
        for (long[] pair : pairings) {
            Match m = new Match();
            m.setStage(Stage.GROUP);
            m.setGroupId(group.getId());
            m.setPlayerAId(pair[0]);
            m.setPlayerBId(pair[1]);
            m.setStatus(MatchStatus.UPCOMING);
            m.setScheduledAt(scheduler.nextSlot());
            m.setWeek(scheduler.currentWeek());
            m.setDay(scheduler.currentDay());
            m.setDisplayOrder(nextOrder++);
            created.add(matchRepository.save(m));
        }
        return created;
    }

    /** Generate fixtures for every group in the tournament. */
    @Transactional
    public List<Match> generateAllGroups(FixtureConfigDto config) {
        List<Match> all = new ArrayList<>();
        for (GroupTable g : groupRepository.findAllByOrderByOrderIdxAsc()) {
            all.addAll(generateGroupFixtures(g.getId(), config));
        }
        return all;
    }

    /** Clear all un-played group fixtures for a group. Played matches are kept. */
    @Transactional
    public int clearGroupFixtures(Long groupId) {
        List<Match> existing = matchRepository.findByGroupIdOrderByScheduledAtAsc(groupId).stream()
                .filter(m -> m.getStage() == Stage.GROUP)
                .filter(m -> m.getStatus() == MatchStatus.UPCOMING)
                .toList();
        existing.forEach(matchRepository::delete);
        return existing.size();
    }

    // ---- circle method -----------------------------------------------------

    /**
     * Returns the round-robin pairings (player A id, player B id) using the
     * circle method. If {@code players.size()} is odd, a bye (-1) is inserted
     * and pairings involving the bye are skipped.
     */
    static List<long[]> circleMethodPairings(List<Player> players) {
        List<Long> ids = new ArrayList<>(players.stream().map(Player::getId).toList());
        if (ids.size() % 2 != 0) {
            ids.add(null); // bye
        }
        int n = ids.size();
        int rounds = n - 1;
        int half = n / 2;

        // Rotate the tail of the array each round. The first slot stays fixed; everyone
        // else rotates clockwise by one position. Pair i with mirror slot.
        List<Long> arrangement = new ArrayList<>(ids);
        List<long[]> out = new ArrayList<>(rounds * half);
        for (int r = 0; r < rounds; r++) {
            for (int i = 0; i < half; i++) {
                Long a = arrangement.get(i);
                Long b = arrangement.get(n - 1 - i);
                if (a == null || b == null) {
                    continue;
                }
                // Alternate home/away by round to keep pairings balanced.
                if ((r + i) % 2 == 0) {
                    out.add(new long[]{a, b});
                } else {
                    out.add(new long[]{b, a});
                }
            }
            // Rotate: keep position 0, shift everyone else right by one (with wraparound).
            Long last = arrangement.remove(arrangement.size() - 1);
            arrangement.add(1, last);
        }
        return out;
    }

    private void refuseIfCompletedMatches(Long groupId) {
        boolean hasPlayed = matchRepository.findByGroupIdOrderByScheduledAtAsc(groupId).stream()
                .anyMatch(m -> m.getStage() == Stage.GROUP
                        && (m.getStatus() == MatchStatus.COMPLETED || m.getStatus() == MatchStatus.LIVE));
        if (hasPlayed) {
            throw new IllegalStateException(
                    "Group " + groupId + " has played matches — refusing to regenerate fixtures");
        }
    }

    // ---- scheduler ---------------------------------------------------------

    /**
     * Stateful cursor that walks match slots in chronological order across the
     * configured weeks/days/slots.
     */
    static final class Scheduler {
        // Admin enters kickoff slots as Dhaka wall-clock ("18:00"); the system
        // stores UTC. Asia/Dhaka has no DST, so a fixed ZoneId is safe.
        private static final ZoneId BD_ZONE = ZoneId.of("Asia/Dhaka");

        private final LocalDate anchor;
        private final int daysPerWeek;
        private final int matchesPerDay;
        private final List<java.time.LocalTime> timeSlots;
        private final int weeksCap;

        private int week;
        private int dayInWeek;
        private int matchOfDay;
        private int slotIdx;

        Scheduler(FixtureConfigDto config) {
            this.anchor = config.startDate().atZone(BD_ZONE).toLocalDate();
            this.daysPerWeek = config.daysPerWeek();
            this.matchesPerDay = config.matchesPerDay();
            this.timeSlots = config.timeSlots();
            this.weeksCap = config.weeksToSpreadAcross();
            this.week = 1;
            this.dayInWeek = 1;
            this.matchOfDay = 0;
            this.slotIdx = 0;
        }

        Instant nextSlot() {
            java.time.LocalTime time = timeSlots.isEmpty()
                    ? java.time.LocalTime.of(18, 0)
                    : timeSlots.get(slotIdx % timeSlots.size());
            LocalDate date = anchor
                    .plusWeeks(week - 1)
                    .plusDays(dayInWeek - 1);
            slotIdx++;
            matchOfDay++;
            if (matchOfDay >= matchesPerDay) {
                matchOfDay = 0;
                dayInWeek++;
                if (dayInWeek > daysPerWeek) {
                    dayInWeek = 1;
                    week++;
                    if (week > weeksCap) {
                        // Keep going past the cap rather than truncating — better to
                        // overflow than silently drop fixtures. The cap is advisory.
                    }
                }
            }
            return date.atTime(time).atZone(BD_ZONE).toInstant();
        }

        int currentWeek() {
            return week;
        }

        int currentDay() {
            return dayInWeek;
        }
    }
}
