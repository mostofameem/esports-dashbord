package com.exabyting.esports.knockout;

import com.exabyting.esports.match.dto.MatchDto;

import java.util.List;

/**
 * Snapshot of the knockout bracket returned by {@code GET /api/public/knockout/bracket}.
 *
 * <p>{@code generated} is {@code false} until an admin calls {@code POST /admin/knockout/generate};
 * the FE uses it to render an empty state vs. the bracket tree.
 *
 * @param generated      whether any knockout matches have been generated
 * @param quarterfinals  the four QF matches (in display order); may be partial
 * @param semifinals     the two SF matches; empty until QF round completes
 * @param thirdPlace     the third-place match; null until both SFs complete
 * @param finalMatch     the final; null until both SFs complete
 * @param champion       winner of the final, once populated
 */
public record BracketDto(
        boolean generated,
        List<MatchDto> quarterfinals,
        List<MatchDto> semifinals,
        MatchDto thirdPlace,
        MatchDto finalMatch,
        ChampionDto champion
) {
    /** Lightweight champion descriptor (no need for full player shape here). */
    public record ChampionDto(
            Long playerId,
            String name,
            String avatarUrl
    ) {
    }
}
