package com.exabyting.esports.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Request body for {@code POST /api/auth/login}.
 *
 * <p>{@code username} and {@code password} are required and bounded to keep the
 * payload well-formed; length caps mirror the {@code admin_user.username} column.
 */
public record LoginRequest(
        @NotBlank(message = "username is required")
        @Size(max = 50, message = "username must be at most 50 characters")
        String username,

        @NotBlank(message = "password is required")
        String password
) {
}
