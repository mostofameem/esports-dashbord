package com.exabyting.esports.player;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;

/**
 * JPA entity mirroring the {@code player} table from
 * {@code V1__create_core_tables.sql}.
 *
 * <p>The cached standings columns ({@code played, wins, draws, losses, gf, ga,
 * gd, points, rank, status}) are <strong>never written directly by application
 * code</strong>. They are recomputed by {@code StandingsService.recomputeAll()}
 * after every result. New rows are valid on insert thanks to SQL defaults.
 *
 * <p>{@code groupId} is stored as a raw {@code Long} foreign key for now. Once
 * task 1.3 (Group module) lands, this should be upgraded to a
 * {@code @ManyToOne} reference to {@code GroupTable}.
 */
@Entity
@Table(name = "player")
public class Player {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "name", nullable = false, length = 100)
    private String name;

    @Column(name = "avatar_url", length = 500)
    private String avatarUrl;

    // TODO Task 1.3: upgrade to @ManyToOne GroupTable once the Group module lands.
    @Column(name = "group_id")
    private Long groupId;

    @Column(name = "played", nullable = false)
    private int played = 0;

    @Column(name = "wins")
    private int wins = 0;

    @Column(name = "draws")
    private int draws = 0;

    @Column(name = "losses")
    private int losses = 0;

    @Column(name = "gf")
    private int gf = 0;

    @Column(name = "ga")
    private int ga = 0;

    @Column(name = "gd")
    private int gd = 0;

    @Column(name = "points")
    private int points = 0;

    // Cached discipline columns — recomputed by StandingsService.recomputeAll()
    // (group-stage only), same lifecycle as gf/ga/gd above.
    @Column(name = "yellow_cards")
    private int yellowCards = 0;

    @Column(name = "red_cards")
    private int redCards = 0;

    @Column(name = "fair_play_points")
    private int fairPlayPoints = 0;

    /** 1-based ranking within the group; {@code null} before group stage. */
    @Column(name = "rank")
    private Integer rank;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private PlayerStatus status = PlayerStatus.NONE;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    // ---- constructors -------------------------------------------------------

    protected Player() {
        // no-arg for JPA
    }

    public Player(String name) {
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

    public String getAvatarUrl() {
        return avatarUrl;
    }

    public void setAvatarUrl(String avatarUrl) {
        this.avatarUrl = avatarUrl;
    }

    public Long getGroupId() {
        return groupId;
    }

    public void setGroupId(Long groupId) {
        this.groupId = groupId;
    }

    public int getPlayed() {
        return played;
    }

    public void setPlayed(int played) {
        this.played = played;
    }

    public int getWins() {
        return wins;
    }

    public void setWins(int wins) {
        this.wins = wins;
    }

    public int getDraws() {
        return draws;
    }

    public void setDraws(int draws) {
        this.draws = draws;
    }

    public int getLosses() {
        return losses;
    }

    public void setLosses(int losses) {
        this.losses = losses;
    }

    public int getGf() {
        return gf;
    }

    public void setGf(int gf) {
        this.gf = gf;
    }

    public int getGa() {
        return ga;
    }

    public void setGa(int ga) {
        this.ga = ga;
    }

    public int getGd() {
        return gd;
    }

    public void setGd(int gd) {
        this.gd = gd;
    }

    public int getPoints() {
        return points;
    }

    public void setPoints(int points) {
        this.points = points;
    }

    public int getYellowCards() {
        return yellowCards;
    }

    public void setYellowCards(int yellowCards) {
        this.yellowCards = yellowCards;
    }

    public int getRedCards() {
        return redCards;
    }

    public void setRedCards(int redCards) {
        this.redCards = redCards;
    }

    public int getFairPlayPoints() {
        return fairPlayPoints;
    }

    public void setFairPlayPoints(int fairPlayPoints) {
        this.fairPlayPoints = fairPlayPoints;
    }

    public Integer getRank() {
        return rank;
    }

    public void setRank(Integer rank) {
        this.rank = rank;
    }

    public PlayerStatus getStatus() {
        return status;
    }

    public void setStatus(PlayerStatus status) {
        this.status = status;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }
}
