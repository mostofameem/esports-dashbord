package com.exabyting.esports.group;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * JPA entity mirroring the {@code group_table} table from
 * {@code V1__create_core_tables.sql}.
 *
 * <p>Table name avoids the reserved SQL keyword {@code GROUP}. Each group
 * belongs to exactly one tournament and carries an {@code orderIdx} so the
 * UI can render them as A, B, C, D in a stable order.
 */
@Entity
@Table(name = "group_table")
public class GroupTable {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "name", nullable = false, length = 50)
    private String name;

    /** FK to {@code tournament(id)}. */
    @Column(name = "tournament_id", nullable = false)
    private Long tournamentId;

    @Column(name = "order_idx", nullable = false)
    private int orderIdx = 0;

    // ---- constructors -------------------------------------------------------

    protected GroupTable() {
        // no-arg for JPA
    }

    public GroupTable(String name, Long tournamentId, int orderIdx) {
        this.name = name;
        this.tournamentId = tournamentId;
        this.orderIdx = orderIdx;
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

    public Long getTournamentId() {
        return tournamentId;
    }

    public void setTournamentId(Long tournamentId) {
        this.tournamentId = tournamentId;
    }

    public int getOrderIdx() {
        return orderIdx;
    }

    public void setOrderIdx(int orderIdx) {
        this.orderIdx = orderIdx;
    }
}
