package com.exabyting.esports.player.dto;

import com.exabyting.esports.player.PlayerStatus;

import java.time.Instant;

/**
 * Full player view returned by the public/admin endpoints.
 *
 * @param id         primary key
 * @param name       display name
 * @param avatarUrl  optional avatar URL (Cloudinary)
 * @param groupId    FK to {@code group_table}; {@code null} if unassigned
 * @param played     cached matches played
 * @param wins       cached wins
 * @param draws      cached draws
 * @param losses     cached losses
 * @param gf         cached goals for
 * @param ga         cached goals against
 * @param gd         cached goal difference (gf - ga)
 * @param points     cached points
 * @param rank       cached 1-based rank within group; {@code null} pre-stage
 * @param status     cached qualification status
 * @param createdAt  row creation timestamp
 */
public record PlayerDto(
        Long id,
        String name,
        String avatarUrl,
        Long groupId,
        int played,
        int wins,
        int draws,
        int losses,
        int gf,
        int ga,
        int gd,
        int points,
        Integer rank,
        PlayerStatus status,
        Instant createdAt
) {
}
