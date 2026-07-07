package com.exabyting.esports.config;

import com.exabyting.esports.common.ApiResponse;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * Lightweight liveness probe. {@code GET /api/health} (context-path is {@code /api})
 * returns {@code { "success": true, "data": { "status": "UP" }, ... }}.
 */
@RestController
public class HealthController {

    @GetMapping("/health")
    public ApiResponse<Map<String, String>> health() {
        return ApiResponse.ok(Map.of("status", "UP"));
    }
}
