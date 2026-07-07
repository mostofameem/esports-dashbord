package com.exabyting.esports.auth.dto;

import java.time.Instant;

/**
 * Successful login response — the bearer token, its expiry, and the username it
 * was issued to. Wrapped in {@code ApiResponse.ok(...)} by {@code AuthController}.
 *
 * @param token     signed JWT, suitable for an {@code Authorization: Bearer <token>} header
 * @param expiresAt absolute expiry of the token
 * @param username  the admin username the token belongs to
 */
public record LoginResponse(
        String token,
        Instant expiresAt,
        String username
) {
}
