package com.exabyting.esports.auth;

import com.exabyting.esports.auth.dto.LoginRequest;
import com.exabyting.esports.auth.dto.LoginResponse;
import com.exabyting.esports.common.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Auth endpoints. Mounted at {@code /api/auth} (context-path is {@code /api}).
 *
 * <p>{@code POST /api/auth/login} accepts {@link LoginRequest} and on success returns
 * {@link ApiResponse} wrapping a {@link LoginResponse} with the JWT.
 */
@RestController
@RequestMapping("/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    public ApiResponse<LoginResponse> login(@Valid @RequestBody LoginRequest request) {
        return ApiResponse.ok(authService.login(request));
    }
}
