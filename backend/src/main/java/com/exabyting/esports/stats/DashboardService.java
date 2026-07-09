package com.exabyting.esports.stats;

import com.exabyting.esports.goal.GoalRepository;
import com.exabyting.esports.group.GroupRepository;
import com.exabyting.esports.match.Match;
import com.exabyting.esports.match.MatchDtoMapper;
import com.exabyting.esports.match.MatchRepository;
import com.exabyting.esports.match.MatchStatus;
import com.exabyting.esports.match.dto.MatchDto;
import com.exabyting.esports.player.Player;
import com.exabyting.esports.player.PlayerRepository;
import com.exabyting.esports.tournament.Tournament;
import com.exabyting.esports.tournament.TournamentRepository;
import com.exabyting.esports.tournament.TournamentStatus;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.context.annotation.Lazy;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;

/**
 * Aggregates the dashboard snapshot.
 *
 * <p>The bulk of the snapshot is cached under {@code "dashboard"} for 30s
 * (configurable via Spring's cache config) and busted by {@link #evict()}.
 * The {@code nextMatch} field is intentionally kept <em>outside</em> the
 * cache — admins flipping a match to LIVE/COMPLETED should be reflected
 * immediately on the dashboard without waiting for the cache TTL or an
 * explicit evict.
 *
 * <p>Because Spring's @Cacheable is proxy-based, the public {@link #buildDashboard()}
 * delegates to {@link #buildDashboardCached()} via an injected self-reference
 * (the proxy) so the cache annotation actually fires.
 */
@Service
public class DashboardService {

    private static final String CACHE = "dashboard";

    private final TournamentRepository tournamentRepository;
    private final MatchRepository matchRepository;
    private final PlayerRepository playerRepository;
    private final GroupRepository groupRepository;
    private final GoalRepository goalRepository;
    private final StatsService statsService;
    private final MatchDtoMapper matchDtoMapper;
    /** Self-reference through the Spring proxy so @Cacheable fires on internal calls. */
    private final DashboardService self;

    public DashboardService(
            TournamentRepository tournamentRepository,
            MatchRepository matchRepository,
            PlayerRepository playerRepository,
            GroupRepository groupRepository,
            GoalRepository goalRepository,
            StatsService statsService,
            MatchDtoMapper matchDtoMapper,
            @Lazy DashboardService self
    ) {
        this.tournamentRepository = tournamentRepository;
        this.matchRepository = matchRepository;
        this.playerRepository = playerRepository;
        this.groupRepository = groupRepository;
        this.goalRepository = goalRepository;
        this.statsService = statsService;
        this.matchDtoMapper = matchDtoMapper;
        this.self = self;
    }

    /**
     * Public dashboard entrypoint. Composes the cached base snapshot with a
     * always-fresh {@code nextMatch} lookup so match-status changes show up
     * on the dashboard without waiting for the cache to expire.
     */
    public DashboardDto buildDashboard() {
        DashboardDto base = self.buildDashboardCached();
        MatchDto nextMatch = self.fetchNextMatch();
        return new DashboardDto(
                base.tournamentName(),
                base.status(),
                base.currentStage(),
                nextMatch,
                base.matchesPlayed(),
                base.remainingMatches(),
                base.totalMatches(),
                base.currentLeader(),
                base.currentTopScorer(),
                base.totalGoals(),
                base.totalPlayers(),
                base.totalGroups(),
                base.champion(),
                base.cards(),
                base.fairPlayLeader()
        );
    }

    /** Always-fresh next match lookup (lowest displayOrder UPCOMING). Not cached. */
    @Transactional(readOnly = true)
    public MatchDto fetchNextMatch() {
        return matchRepository
                .findFirstByStatusOrderByDisplayOrderAsc(MatchStatus.UPCOMING)
                .map(matchDtoMapper::toListDto)
                .orElse(null);
    }

    /** Cached portion of the dashboard — everything except {@code nextMatch}. */
    @Cacheable(CACHE)
    @Transactional(readOnly = true)
    public DashboardDto buildDashboardCached() {
        Tournament tournament = tournamentRepository.findFirstByStatus(TournamentStatus.ACTIVE)
                .or(() -> tournamentRepository.findFirstByStatus(TournamentStatus.DRAFT))
                .orElse(null);

        // If no tournament exists at all, return an empty snapshot rather than 404 — the
        // FE dashboard still wants to render a "tournament coming soon" state.
        if (tournament == null) {
            return new DashboardDto(
                    "Tournament",
                    TournamentStatus.DRAFT.name(),
                    com.exabyting.esports.tournament.Stage.REGISTRATION.name(),
                    null,
                    0, 0, 0,
                    null,
                    null,
                    0,
                    playerRepository.count(),
                    groupRepository.count(),
                    null,
                    new DashboardDto.CardStats(0, 0),
                    null
            );
        }

        List<Match> all = matchRepository.findAll();
        long totalMatches = all.stream().filter(m -> m.getStatus() != MatchStatus.CANCELLED).count();
        long matchesPlayed = all.stream().filter(m -> m.getStatus() == MatchStatus.COMPLETED).count();
        long remaining = totalMatches - matchesPlayed;

        DashboardDto.CurrentLeader leader = playerRepository.findFirstByOrderByPointsDesc()
                .filter(p -> p.getPoints() > 0)
                .map(p -> new DashboardDto.CurrentLeader(p.getId(), p.getName(), p.getPoints()))
                .orElse(null);

        DashboardDto.CurrentTopScorer topScorer = goalRepository
                .findTopScorers(org.springframework.data.domain.PageRequest.of(0, 1))
                .stream()
                .findFirst()
                .map(row -> {
                    Player p = playerRepository.findById(row.getPlayerId()).orElse(null);
                    if (p == null) {
                        return null;
                    }
                    return new DashboardDto.CurrentTopScorer(
                            p.getId(), p.getName(), row.getGoalCount());
                })
                .orElse(null);

        long totalYellow = 0;
        long totalRed = 0;
        for (Match m : all) {
            if (m.getStatus() != MatchStatus.COMPLETED) {
                continue;
            }
            totalYellow += m.getYellowA() + m.getYellowB();
            totalRed += m.getRedA() + m.getRedB();
        }
        DashboardDto.CardStats cardStats = new DashboardDto.CardStats(totalYellow, totalRed);

        // Fair play leader: lowest fair_play_points among players who've played.
        DashboardDto.FairPlayLeader fairPlayLeader = null;
        Player best = null;
        for (Player p : playerRepository.findAll()) {
            if (p.getPlayed() <= 0) {
                continue;
            }
            if (best == null || p.getFairPlayPoints() < best.getFairPlayPoints()) {
                best = p;
            }
        }
        if (best != null) {
            fairPlayLeader = new DashboardDto.FairPlayLeader(
                    best.getId(), best.getName(), best.getFairPlayPoints());
        }

        long totalGoals = statsService.tournamentStats().totalGoals();

        DashboardDto.Champion champion = null;
        if (tournament.getChampionPlayerId() != null) {
            Player p = playerRepository.findById(tournament.getChampionPlayerId()).orElse(null);
            if (p != null) {
                champion = new DashboardDto.Champion(p.getId(), p.getName(), p.getAvatarUrl());
            }
        }

        return new DashboardDto(
                tournament.getName(),
                tournament.getStatus().name(),
                tournament.getCurrentStage().name(),
                null,
                matchesPlayed,
                remaining,
                totalMatches,
                leader,
                topScorer,
                totalGoals,
                playerRepository.count(),
                groupRepository.count(),
                champion,
                cardStats,
                fairPlayLeader
        );
    }

    /** Bust the cache — called by result submission + tournament stage transitions. */
    @CacheEvict(value = CACHE, allEntries = true)
    public void evict() {
        // no body — annotation does the work
    }
}
