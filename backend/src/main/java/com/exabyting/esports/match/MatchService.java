package com.exabyting.esports.match;

import com.exabyting.esports.common.NotFoundException;
import com.exabyting.esports.match.dto.GoalSummaryDto;
import com.exabyting.esports.match.dto.MatchCreateDto;
import com.exabyting.esports.match.dto.MatchDetailDto;
import com.exabyting.esports.match.dto.MatchDto;
import com.exabyting.esports.match.dto.MatchReorderDto;
import com.exabyting.esports.match.dto.MatchUpdateDto;
import com.exabyting.esports.player.MatchSummaryMapper;
import com.exabyting.esports.player.PlayerRepository;
import com.exabyting.esports.player.dto.MatchSummaryDto;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;

/**
 * Business logic for {@link Match} resources.
 *
 * <p>Result submission (score + scorers + standings recomputation) lives in
 * {@code ResultService} (task 2.4) — this service only manages lifecycle.
 */
@Service
public class MatchService {

    private static final String RESOURCE = "Match";
    /** Cap on {@code size} for the admin listing — prevents runaway page requests. */
    private static final int MAX_PAGE_SIZE = 200;

    private final MatchRepository repository;
    private final PlayerRepository playerRepository;
    private final MatchSummaryMapper summaryMapper;
    private final MatchDtoMapper dtoMapper;

    public MatchService(
            MatchRepository repository,
            PlayerRepository playerRepository,
            MatchSummaryMapper summaryMapper,
            MatchDtoMapper dtoMapper
    ) {
        this.repository = repository;
        this.playerRepository = playerRepository;
        this.summaryMapper = summaryMapper;
        this.dtoMapper = dtoMapper;
    }

    @Transactional(readOnly = true)
    public List<MatchDto> list(Stage stage, Long groupId, Integer week, MatchStatus status) {
        return repository.findAll().stream()
                // Placeholder knockout matches (SF/Final/3rd before the prior round
                // completes) have null players and shouldn't surface on public lists.
                .filter(m -> m.getPlayerAId() != null && m.getPlayerBId() != null)
                .filter(m -> stage == null || stage == m.getStage())
                .filter(m -> groupId == null || Objects.equals(groupId, m.getGroupId()))
                .filter(m -> week == null || Objects.equals(week, m.getWeek()))
                .filter(m -> status == null || status == m.getStatus())
                .sorted(Comparator
                        .comparing(Match::getDisplayOrder)
                        .thenComparing(Match::getScheduledAt,
                                Comparator.nullsLast(Comparator.naturalOrder())))
                .map(this::toListDto)
                .toList();
    }

    /**
     * Admin listing — server-side filter by stage/status and pagination. Sort
     * matches the public list (displayOrder then scheduledAt) so the admin
     * table reads top-to-bottom in the same order the public sees.
     *
     * <p>Page size is clamped to {@code [1, MAX_PAGE_SIZE]} so a stray client
     * request can't ask for a million-row page.
     */
    @Transactional(readOnly = true)
    public Page<MatchDto> listForAdmin(Stage stage, MatchStatus status, int page, int size) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), MAX_PAGE_SIZE);
        Pageable pageable = PageRequest.of(safePage, safeSize,
                Sort.by("displayOrder").ascending()
                        .and(Sort.by("scheduledAt").ascending()));
        return repository.findForAdmin(stage, status, pageable).map(this::toListDto);
    }

    @Transactional(readOnly = true)
    public MatchDetailDto get(Long id) {
        return toDetailDto(requireMatch(id));
    }

    @Transactional(readOnly = true)
    public MatchDto next() {
        return repository.findFirstByStatusOrderByDisplayOrderAsc(MatchStatus.UPCOMING)
                .map(this::toListDto)
                .orElse(null);
    }

    @Transactional
    public MatchDto create(MatchCreateDto dto) {
        if (dto.stage() == Stage.GROUP && dto.groupId() == null) {
            throw new IllegalArgumentException("Group-stage matches require a groupId");
        }
        if (Objects.equals(dto.playerAId(), dto.playerBId())) {
            throw new IllegalArgumentException("playerAId and playerBId must differ");
        }
        // Verify both players exist.
        playerRepository.findById(dto.playerAId())
                .orElseThrow(() -> new NotFoundException("Player", dto.playerAId()));
        playerRepository.findById(dto.playerBId())
                .orElseThrow(() -> new NotFoundException("Player", dto.playerBId()));

        Match entity = new Match();
        entity.setStage(dto.stage());
        entity.setGroupId(dto.groupId());
        entity.setPlayerAId(dto.playerAId());
        entity.setPlayerBId(dto.playerBId());
        entity.setScheduledAt(dto.scheduledAt());
        entity.setWeek(dto.week());
        entity.setDay(dto.day());
        entity.setStatus(MatchStatus.UPCOMING);
        return toListDto(repository.save(entity));
    }

    @Transactional
    public MatchDto update(Long id, MatchUpdateDto dto) {
        Match match = requireMatch(id);
        if (match.getStatus() != MatchStatus.UPCOMING) {
            throw new IllegalStateException(
                    "Match " + id + " is " + match.getStatus() + " — only UPCOMING can be edited");
        }
        if (dto.scheduledAt() != null) {
            match.setScheduledAt(dto.scheduledAt());
        }
        if (dto.week() != null) {
            match.setWeek(dto.week());
        }
        if (dto.day() != null) {
            match.setDay(dto.day());
        }
        return toListDto(match);
    }

    @Transactional
    public void delete(Long id) {
        Match match = requireMatch(id);
        if (match.getStatus() != MatchStatus.UPCOMING) {
            throw new IllegalStateException(
                    "Match " + id + " is " + match.getStatus() + " — only UPCOMING can be deleted");
        }
        repository.delete(match);
    }

    /**
     * Bulk delete. Refuses the whole batch if any id is missing or any
     * referenced match is not {@code UPCOMING} — partial deletes would
     * surprise the user with an inconsistent result set.
     */
    @Transactional
    public void deleteMany(List<Long> ids) {
        if (ids == null || ids.isEmpty()) {
            return;
        }
        List<Match> matches = repository.findAllById(ids);
        if (matches.size() != ids.size()) {
            List<Long> foundIds = matches.stream().map(Match::getId).toList();
            List<Long> missing = ids.stream().filter(id -> !foundIds.contains(id)).toList();
            throw new NotFoundException("Match not found: " + missing);
        }
        for (Match match : matches) {
            if (match.getStatus() != MatchStatus.UPCOMING) {
                throw new IllegalStateException(
                        "Match " + match.getId() + " is " + match.getStatus()
                                + " — only UPCOMING can be deleted");
            }
        }
        repository.deleteAll(matches);
    }

    /**
     * Apply new {@code displayOrder} values to a batch of matches. Refuses
     * non-{@code UPCOMING} matches — once a match has been played its position
     * in the admin table is final, and silently reordering it would surprise
     * the admin. Returns the full re-sorted list (as a single "page" so the
     * cache shape matches {@link #listForAdmin}).
     */
    @Transactional
    public Page<MatchDto> reorder(MatchReorderDto dto) {
        for (MatchReorderDto.Item item : dto.items()) {
            Match match = requireMatch(item.id());
            if (match.getStatus() != MatchStatus.UPCOMING) {
                throw new IllegalStateException(
                        "Match " + item.id() + " is " + match.getStatus()
                                + " — only UPCOMING can be reordered");
            }
            match.setDisplayOrder(item.displayOrder());
        }
        List<MatchDto> reSorted = repository.findAll().stream()
                .sorted(Comparator
                        .comparing(Match::getDisplayOrder)
                        .thenComparing(Match::getScheduledAt,
                                Comparator.nullsLast(Comparator.naturalOrder())))
                .map(this::toListDto)
                .toList();
        // Wrap as a single page so the frontend cache shape (Page<MatchDto>) stays
        // consistent with listForAdmin — clients can swap .content in directly.
        return new org.springframework.data.domain.PageImpl<>(
                reSorted,
                PageRequest.of(0, Math.max(reSorted.size(), 1)),
                reSorted.size());
    }

    @Transactional
    public MatchDto setLive(Long id) {
        Match match = requireMatch(id);
        match.setStatus(MatchStatus.LIVE);
        return toListDto(match);
    }

    @Transactional
    public MatchDto cancel(Long id) {
        Match match = requireMatch(id);
        match.setStatus(MatchStatus.CANCELLED);
        return toListDto(match);
    }

    /** Recent matches for a player (as A or B), scheduled-ascending; clamped to {@code limit}. */
    @Transactional(readOnly = true)
    public List<MatchSummaryDto> getRecentForPlayer(Long playerId, int limit) {
        playerRepository.findById(playerId)
                .orElseThrow(() -> new NotFoundException("Player", playerId));
        List<Match> matches = repository
                .findByPlayerAIdOrPlayerBIdOrderByScheduledAtAsc(playerId, playerId);
        int safeLimit = Math.max(0, limit);
        return matches.stream()
                .filter(m -> m.getStatus() == MatchStatus.COMPLETED)
                .sorted(Comparator.comparing(
                        Match::getScheduledAt,
                        Comparator.nullsLast(Comparator.reverseOrder())))
                .limit(safeLimit)
                .map(m -> summaryMapper.toSummary(m, playerId))
                .toList();
    }

    private Match requireMatch(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new NotFoundException(RESOURCE, id));
    }

    private MatchDto toListDto(Match m) {
        return dtoMapper.toListDto(m);
    }

    private MatchDetailDto toDetailDto(Match m) {
        return dtoMapper.toDetailDto(m);
    }
}
