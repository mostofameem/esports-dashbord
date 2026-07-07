package com.exabyting.esports.goal;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * Spring Data JPA repository for {@link Goal}.
 *
 * <p>Own goals are excluded from top-scorer / player-tally queries via the
 * {@code own_goal = false} filter; they are kept for match-history display.
 */
@Repository
public interface GoalRepository extends JpaRepository<Goal, Long> {

    /** All goals in a single match, ordered by minute. */
    List<Goal> findByMatchIdOrderByMinuteAsc(Long matchId);

    /** All goals scored by a single player (own goals excluded). */
    @Query("SELECT g FROM Goal g WHERE g.playerId = :playerId AND g.ownGoal = false ORDER BY g.createdAt DESC")
    List<Goal> findScoredByPlayer(@Param("playerId") Long playerId);

    /** All goals across a set of matches — used to batch-load goals for fixtures lists. */
    List<Goal> findAllByMatchIdIn(List<Long> matchIds);

    /** Total non-own-goal goals scored by a player. */
    @Query("SELECT COUNT(g) FROM Goal g WHERE g.playerId = :playerId AND g.ownGoal = false")
    long countGoalsByPlayer(@Param("playerId") Long playerId);

    /** Distinct matches in which a player scored (used to compute goals-per-match average). */
    @Query("SELECT COUNT(DISTINCT g.matchId) FROM Goal g WHERE g.playerId = :playerId AND g.ownGoal = false")
    long countDistinctMatchesByPlayer(@Param("playerId") Long playerId);

    /** Hat-trick count = matches where a single player scored 3+ goals. */
    @Query(value = """
            SELECT COUNT(*) FROM (
                SELECT match_id
                FROM goal
                WHERE player_id = :playerId AND own_goal = false
                GROUP BY match_id
                HAVING COUNT(*) >= 3
            ) AS hat_trick_matches
            """, nativeQuery = true)
    long countHatTricksByPlayer(@Param("playerId") Long playerId);

    /**
     * Top-scorer aggregate. Returns one row per player with
     * {@code [playerId, goalCount]}, ordered by goals desc, then by player id.
     */
    @Query("""
            SELECT g.playerId AS playerId, COUNT(g) AS goalCount
            FROM Goal g
            WHERE g.ownGoal = false
            GROUP BY g.playerId
            ORDER BY COUNT(g) DESC, g.playerId ASC
            """)
    List<ScorerProjection> findTopScorers(Pageable pageable);

    /** Remove every goal belonging to a match — used when re-recording results. */
    @Modifying
    @Query("DELETE FROM Goal g WHERE g.matchId = :matchId")
    int deleteByMatchId(@Param("matchId") Long matchId);

    /** Projection used by {@link #findTopScorers(Pageable)}. */
    interface ScorerProjection {
        Long getPlayerId();
        Long getGoalCount();
    }
}
