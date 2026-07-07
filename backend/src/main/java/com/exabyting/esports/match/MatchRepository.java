package com.exabyting.esports.match;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/**
 * Spring Data JPA repository for {@link Match}.
 */
@Repository
public interface MatchRepository extends JpaRepository<Match, Long> {

    /**
     * Paginated, server-side filtered listing for the admin table. Both
     * filters are optional — {@code null} means "no filter on this column".
     * Sort is supplied by the caller via the {@link Pageable}.
     */
    @Query("""
            SELECT m FROM Match m
            WHERE (:stage IS NULL OR m.stage = :stage)
              AND (:status IS NULL OR m.status = :status)
            """)
    Page<Match> findForAdmin(
            @Param("stage") Stage stage,
            @Param("status") MatchStatus status,
            Pageable pageable
    );

    /** Matches in a given stage and status (e.g. all live knockout matches). */
    List<Match> findByStageAndStatus(Stage stage, MatchStatus status);

    /** All matches in a group, earliest scheduled first. */
    List<Match> findByGroupIdOrderByScheduledAtAsc(Long groupId);

    /** All matches in a week+day slot. */
    List<Match> findByWeekAndDay(Integer week, Integer day);

    /** The next match to play in a stage (earliest scheduled UPCOMING). */
    Optional<Match> findFirstByStageAndStatusOrderByScheduledAtAsc(Stage stage, MatchStatus status);

    /** All matches in a single status. */
    List<Match> findByStatus(MatchStatus status);

    /** Matches in any of the given statuses. */
    List<Match> findByStatusIn(List<MatchStatus> statuses);

    /** All matches featuring a player (as A or B), earliest scheduled first. */
    List<Match> findByPlayerAIdOrPlayerBIdOrderByScheduledAtAsc(Long playerAId, Long playerBId);

    /**
     * Lowest-displayOrder UPCOMING match overall — the next match shown on the
     * dashboard spotlight. {@code display_order} is {@code NOT NULL} with a
     * default of 0, so this is well-defined even when no matches have been
     * explicitly reordered.
     */
    Optional<Match> findFirstByStatusOrderByDisplayOrderAsc(MatchStatus status);

    /** Highest display_order in a stage, or empty if no matches exist. Used by FixtureService to seed a running offset. */
    @Query("SELECT MAX(m.displayOrder) FROM Match m WHERE m.stage = :stage")
    Optional<Integer> findMaxDisplayOrderByStage(@Param("stage") Stage stage);

    /**
     * Highest display_order across all stages, or empty if no matches exist.
     * Used by {@code KnockoutService.createMatch} so knockout matches get
     * globally-sequential orders that follow group matches and stay ordered
     * QF1..QF4, SF1..SF2, FINAL, 3RD — instead of per-stage counters that
     * interleave when sorted.
     */
    @Query("SELECT MAX(m.displayOrder) FROM Match m")
    Optional<Integer> findMaxDisplayOrder();
}
