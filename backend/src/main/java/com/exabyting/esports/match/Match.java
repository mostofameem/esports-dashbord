package com.exabyting.esports.match;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.Instant;

/**
 * JPA entity mirroring the {@code match} table from
 * {@code V1__create_core_tables.sql}.
 *
 * <p>Both group-stage and knockout matches live in this table; the
 * {@link Stage} field distinguishes them. FKs are stored as raw {@code Long}s
 * (no JPA relations) to keep the model flat and avoid lazy-loading surprises.
 *
 * <p>Cached standings columns on {@code player} are <strong>never</strong>
 * mutated here — that happens in {@code StandingsService.recomputeAll()} via
 * {@code ResultService.submitResult(...)} (task 2.4).
 */
@Entity
@Table(name = "match")
public class Match {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(name = "stage", nullable = false, length = 20)
    private Stage stage;

    /** FK to {@code group_table(id)}; {@code null} for knockout. */
    @Column(name = "group_id")
    private Long groupId;

    @Column(name = "player_a_id")
    private Long playerAId;

    @Column(name = "player_b_id")
    private Long playerBId;

    @Column(name = "score_a")
    private Integer scoreA;

    @Column(name = "score_b")
    private Integer scoreB;

    /** FK to {@code player(id)}; set when the match completes. */
    @Column(name = "winner_id")
    private Long winnerId;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private MatchStatus status = MatchStatus.UPCOMING;

    @Column(name = "scheduled_at")
    private Instant scheduledAt;

    @Column(name = "week")
    private Integer week;

    @Column(name = "day")
    private Integer day;

    /** FK to {@code player(id)}; man of the match. */
    @Column(name = "motm_player_id")
    private Long motmPlayerId;

    @Column(name = "notes", columnDefinition = "text")
    private String notes;

    /** Admin-controlled display position; only meaningful for the admin fixtures view. */
    @Column(name = "display_order", nullable = false)
    private int displayOrder = 0;

    // ---- discipline (per side) --------------------------------------------
    // Folded into player.yellow_cards / red_cards / fair_play_points by
    // StandingsService.recomputeAll() — same pattern as scoreA/scoreB → gf/ga/gd.
    @Column(name = "yellow_a", nullable = false)
    private int yellowA = 0;

    @Column(name = "yellow_b", nullable = false)
    private int yellowB = 0;

    @Column(name = "red_a", nullable = false)
    private int redA = 0;

    @Column(name = "red_b", nullable = false)
    private int redB = 0;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    // ---- constructors -------------------------------------------------------

    public Match() {
        // no-arg — JPA + cross-package creation by services that build fixtures/knockouts.
    }

    // ---- accessors ----------------------------------------------------------

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Stage getStage() {
        return stage;
    }

    public void setStage(Stage stage) {
        this.stage = stage;
    }

    public Long getGroupId() {
        return groupId;
    }

    public void setGroupId(Long groupId) {
        this.groupId = groupId;
    }

    public Long getPlayerAId() {
        return playerAId;
    }

    public void setPlayerAId(Long playerAId) {
        this.playerAId = playerAId;
    }

    public Long getPlayerBId() {
        return playerBId;
    }

    public void setPlayerBId(Long playerBId) {
        this.playerBId = playerBId;
    }

    public Integer getScoreA() {
        return scoreA;
    }

    public void setScoreA(Integer scoreA) {
        this.scoreA = scoreA;
    }

    public Integer getScoreB() {
        return scoreB;
    }

    public void setScoreB(Integer scoreB) {
        this.scoreB = scoreB;
    }

    public Long getWinnerId() {
        return winnerId;
    }

    public void setWinnerId(Long winnerId) {
        this.winnerId = winnerId;
    }

    public MatchStatus getStatus() {
        return status;
    }

    public void setStatus(MatchStatus status) {
        this.status = status;
    }

    public Instant getScheduledAt() {
        return scheduledAt;
    }

    public void setScheduledAt(Instant scheduledAt) {
        this.scheduledAt = scheduledAt;
    }

    public Integer getWeek() {
        return week;
    }

    public void setWeek(Integer week) {
        this.week = week;
    }

    public Integer getDay() {
        return day;
    }

    public void setDay(Integer day) {
        this.day = day;
    }

    public Long getMotmPlayerId() {
        return motmPlayerId;
    }

    public void setMotmPlayerId(Long motmPlayerId) {
        this.motmPlayerId = motmPlayerId;
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = notes;
    }

    public int getDisplayOrder() {
        return displayOrder;
    }

    public void setDisplayOrder(int displayOrder) {
        this.displayOrder = displayOrder;
    }

    public int getYellowA() {
        return yellowA;
    }

    public void setYellowA(int yellowA) {
        this.yellowA = yellowA;
    }

    public int getYellowB() {
        return yellowB;
    }

    public void setYellowB(int yellowB) {
        this.yellowB = yellowB;
    }

    public int getRedA() {
        return redA;
    }

    public void setRedA(int redA) {
        this.redA = redA;
    }

    public int getRedB() {
        return redB;
    }

    public void setRedB(int redB) {
        this.redB = redB;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = updatedAt;
    }
}
