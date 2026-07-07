package com.exabyting.esports.tournament;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;

/**
 * JPA entity mirroring the {@code tournament} table from
 * {@code V1__create_core_tables.sql}.
 *
 * <p>Single-row pattern: at most one row has {@code status='ACTIVE'} at a time.
 * The {@code champion_player_id} FK is resolved when the tournament completes
 * (set by {@code TournamentService.complete(...)}).
 */
@Entity
@Table(name = "tournament")
public class Tournament {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "name", nullable = false, length = 255)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private TournamentStatus status = TournamentStatus.DRAFT;

    @Enumerated(EnumType.STRING)
    @Column(name = "current_stage", nullable = false, length = 30)
    private Stage currentStage = Stage.REGISTRATION;

    @Column(name = "started_at")
    private Instant startedAt;

    @Column(name = "ended_at")
    private Instant endedAt;

    /** FK to {@code player(id)}; set when tournament completes. */
    @Column(name = "champion_player_id")
    private Long championPlayerId;

    // ---- constructors -------------------------------------------------------

    protected Tournament() {
        // no-arg for JPA
    }

    public Tournament(String name) {
        this.name = name;
    }

    // ---- accessors ----------------------------------------------------------

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public TournamentStatus getStatus() {
        return status;
    }

    public void setStatus(TournamentStatus status) {
        this.status = status;
    }

    public Stage getCurrentStage() {
        return currentStage;
    }

    public void setCurrentStage(Stage currentStage) {
        this.currentStage = currentStage;
    }

    public Instant getStartedAt() {
        return startedAt;
    }

    public void setStartedAt(Instant startedAt) {
        this.startedAt = startedAt;
    }

    public Instant getEndedAt() {
        return endedAt;
    }

    public void setEndedAt(Instant endedAt) {
        this.endedAt = endedAt;
    }

    public Long getChampionPlayerId() {
        return championPlayerId;
    }

    public void setChampionPlayerId(Long championPlayerId) {
        this.championPlayerId = championPlayerId;
    }
}
