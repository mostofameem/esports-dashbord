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
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;

/**
 * Aggregates the dashboard snapshot.
 *
 * <p>Cached under {@code "dashboard"} for 30s (configurable via Spring's
 * cache config). Result submission paths call {@link #evict()} to bust the
 * cache so the dashboard updates immediately after a result is posted.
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

    public DashboardService(
            TournamentRepository tournamentRepository,
            MatchRepository matchRepository,
            PlayerRepository playerRepository,
            GroupRepository groupRepository,
            GoalRepository goalRepository,
            StatsService statsService,
            MatchDtoMapper matchDtoMapper
    ) {
        this.tournamentRepository = tournamentRepository;
        this.matchRepository = matchRepository;
        this.playerRepository = playerRepository;
        this.groupRepository = groupRepository;
        this.goalRepository = goalRepository;
        this.statsService = statsService;
        this.matchDtoMapper = matchDtoMapper;
    }

    /** Build (or fetch from cache) the dashboard snapshot for the active tournament. */
    @Cacheable(CACHE)
    @Transactional(readOnly = true)
    public DashboardDto buildDashboard() {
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
                    null
            );
        }

        List<Match> all = matchRepository.findAll();
        long totalMatches = all.stream().filter(m -> m.getStatus() != MatchStatus.CANCELLED).count();
        long matchesPlayed = all.stream().filter(m -> m.getStatus() == MatchStatus.COMPLETED).count();
        long remaining = totalMatches - matchesPlayed;

        MatchDto nextMatch = matchRepository
                .findFirstByStatusOrderByDisplayOrderAsc(MatchStatus.UPCOMING)
                .map(matchDtoMapper::toListDto)
                .orElse(null);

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
                nextMatch,
                matchesPlayed,
                remaining,
                totalMatches,
                leader,
                topScorer,
                totalGoals,
                playerRepository.count(),
                groupRepository.count(),
                champion
        );
    }

    /** Bust the cache — called by result submission + tournament stage transitions. */
    @CacheEvict(value = CACHE, allEntries = true)
    public void evict() {
        // no body — annotation does the work
    }
}
