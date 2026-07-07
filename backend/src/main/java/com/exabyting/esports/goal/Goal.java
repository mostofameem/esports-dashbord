package com.exabyting.esports.goal;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;

/**
 * JPA entity mirroring the {@code goal} table from {@code V1__create_core_tables.sql}.
 *
 * <p>A row records one goal in a match: who scored (or own-goal), in which minute.
 * Cascade-deleted when the parent {@code Match} is deleted.
 *
 * <p>Own goals count toward the scoring team's tally but are excluded from
 * top-scorer leaderboards — see {@code GoalService.topScorers}.
 */
@Entity
@Table(name = "goal")
public class Goal {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "match_id", nullable = false)
    private Long matchId;

    @Column(name = "player_id", nullable = false)
    private Long playerId;

    /** Game-time minute of the goal; nullable because not all scoreboards record it. */
    @Column(name = "minute")
    private Integer minute;

    @Column(name = "own_goal", nullable = false)
    private boolean ownGoal = false;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected Goal() {
    }

    public Goal(Long matchId, Long playerId, Integer minute, boolean ownGoal) {
        this.matchId = matchId;
        this.playerId = playerId;
        this.minute = minute;
        this.ownGoal = ownGoal;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getMatchId() {
        return matchId;
    }

    public void setMatchId(Long matchId) {
        this.matchId = matchId;
    }

    public Long getPlayerId() {
        return playerId;
    }

    public void setPlayerId(Long playerId) {
        this.playerId = playerId;
    }

    public Integer getMinute() {
        return minute;
    }

    public void setMinute(Integer minute) {
        this.minute = minute;
    }

    public boolean isOwnGoal() {
        return ownGoal;
    }

    public void setOwnGoal(boolean ownGoal) {
        this.ownGoal = ownGoal;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }
}
