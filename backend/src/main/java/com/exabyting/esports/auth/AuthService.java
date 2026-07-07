package com.exabyting.esports.auth;

import com.exabyting.esports.auth.dto.LoginRequest;
import com.exabyting.esports.auth.dto.LoginResponse;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;

/**
 * Login flow: delegate credential verification to Spring Security's
 * {@link AuthenticationManager} (which consults {@link AdminUserDetailsService}
 * + BCrypt via {@code DaoAuthenticationProvider}), then mint a JWT via
 * {@link JwtService} on success.
 */
@Service
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;

    public AuthService(AuthenticationManager authenticationManager, JwtService jwtService) {
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
    }

    /**
     * Authenticate credentials and return a signed JWT + its expiry.
     *
     * @throws org.springframework.security.core.AuthenticationException
     *         if the username/password do not match (translated to 401 by GlobalExceptionHandler)
     */
    public LoginResponse login(LoginRequest request) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.username(), request.password())
        );
        String username = authentication.getName();
        String token = jwtService.generateToken(username);
        return new LoginResponse(token, jwtService.expirationForTokenIssuedNow(), username);
    }
}
