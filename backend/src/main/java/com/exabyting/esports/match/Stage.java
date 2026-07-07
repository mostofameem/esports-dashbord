package com.exabyting.esports.match;

/**
 * Stage of a match. Group-stage matches carry a {@code groupId}; knockout
 * stages (QF/SF/THIRD_PLACE/FINAL) have {@code groupId = null}.
 */
public enum Stage {
    GROUP,
    QUARTERFINAL,
    SEMIFINAL,
    THIRD_PLACE,
    FINAL
}
