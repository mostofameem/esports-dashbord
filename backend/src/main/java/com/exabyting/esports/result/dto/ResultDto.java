package com.exabyting.esports.result.dto;

import com.exabyting.esports.goal.dto.GoalInputDto;
import jakarta.validation.constraints.NotNull;

import java.util.List;

/**
 * Result submission payload for {@code POST /api/admin/matches/{id}/result}.
 *
 * @param scoreA       goals scored by player A
 * @param scoreB       goals scored by player B
 * @param winnerId     explicit winner (null for a draw). When provided must be
 *                     one of {@code playerAId}/{@code playerBId}; required for
 *                     knockout matches, forbidden-as-draw outside GROUP stage.
 * @param motmPlayerId man-of-the-match; must be one of the two players or null
 * @param notes        optional free-form notes
 * @param goals        per-goal records; non-own-goal sum for A must equal
 *                     {@code scoreA} and for B must equal {@code scoreB}
 * @param yellowA      yellow cards shown to player A (null → 0)
 * @param yellowB      yellow cards shown to player B (null → 0)
 * @param redA         red cards shown to player A (null → 0)
 * @param redB         red cards shown to player B (null → 0)
 */
public record ResultDto(
        @NotNull Integer scoreA,
        @NotNull Integer scoreB,
        Long winnerId,
        Long motmPlayerId,
        String notes,
        List<GoalInputDto> goals,
        Integer yellowA,
        Integer yellowB,
        Integer redA,
        Integer redB
) {
}
