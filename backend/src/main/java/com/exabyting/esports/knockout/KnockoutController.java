package com.exabyting.esports.knockout;

import com.exabyting.esports.common.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/**
 * Knockout endpoints. Mounted at {@code /knockout}; runtime URLs follow the
 * {@code /api/public/knockout/**} (open) and {@code /api/admin/knockout/**}
 * (ROLE_ADMIN) split.
 */
@RestController
public class KnockoutController {

    private final KnockoutService knockoutService;

    public KnockoutController(KnockoutService knockoutService) {
        this.knockoutService = knockoutService;
    }

    /** Bracket snapshot — QF/SF/FINAL/THIRD_PLACE + champion. */
    @GetMapping("/public/knockout/bracket")
    public ApiResponse<BracketDto> bracket() {
        return ApiResponse.ok(knockoutService.getBracket());
    }

    /**
     * Seed the bracket from group standings. The four QF pairings are supplied
     * by the admin in the request body (slot codes like {@code "A1"}). Idempotent-refuse:
     * reset first.
     */
    @PostMapping("/admin/knockout/generate")
    public ApiResponse<BracketDto> generate(@Valid @RequestBody BracketSeedDto dto) {
        return ApiResponse.ok(knockoutService.generateBracket(dto));
    }

    /** Wipe all knockout matches. Use before regenerating or after a tournament reset. */
    @PostMapping("/admin/knockout/reset")
    public ApiResponse<Integer> reset() {
        return ApiResponse.ok(knockoutService.resetBracket());
    }
}
