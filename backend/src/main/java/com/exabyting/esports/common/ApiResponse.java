package com.exabyting.esports.common;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.time.Instant;

/**
 * Standard envelope for every API response.
 *
 * <pre>
 * { "success": true,  "data": T, "error": null,    "timestamp": "..." }
 * { "success": false, "data": null, "error": "...", "timestamp": "..." }
 * </pre>
 *
 * @param <T> type of the {@code data} payload
 */
@JsonInclude(JsonInclude.Include.ALWAYS)
public record ApiResponse<T>(
        boolean success,
        T data,
        String error,
        Instant timestamp
) {

    /** Build a successful response wrapping {@code data}. */
    public static <T> ApiResponse<T> ok(T data) {
        return new ApiResponse<>(true, data, null, Instant.now());
    }

    /** Build a successful response with no payload. */
    public static <T> ApiResponse<T> ok() {
        return new ApiResponse<>(true, null, null, Instant.now());
    }

    /** Build a failure response carrying an error message. */
    public static <T> ApiResponse<T> error(String message) {
        return new ApiResponse<>(false, null, message, Instant.now());
    }
}
