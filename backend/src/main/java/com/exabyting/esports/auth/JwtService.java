package com.exabyting.esports.auth;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.time.Instant;
import java.util.Date;

/**
 * JWT generation / parsing / validation built on jjwt 0.12.x.
 *
 * <p>Tokens are signed with HMAC-SHA256 using {@code app.jwt.secret}. The subject
 * is the admin username and a {@code role} claim of {@code ROLE_ADMIN} is included
 * so downstream security rules can match {@code hasRole('ADMIN')}. Expiry is
 * controlled by {@code app.jwt.expiration-ms} (default 24h via {@code application.yml}).
 *
 * <p>The signing key is derived from the secret via {@link Keys#hmacShaKeyFor}.
 * The secret should be at least 256 bits (32 bytes) — the default placeholder in
 * {@code application.yml} already meets that length.
 */
@Service
public class JwtService {

    /** Custom claim key holding the Spring Security role ({@code ROLE_ADMIN}). */
    public static final String ROLE_CLAIM = "role";

    private static final String ROLE_ADMIN = "ROLE_ADMIN";

    private final SecretKey signingKey;
    private final long expirationMillis;

    public JwtService(
            @Value("${app.jwt.secret}") String secret,
            @Value("${app.jwt.expiration-ms}") long expirationMillis
    ) {
        this.signingKey = Keys.hmacShaKeyFor(decodeSigningKeyBytes(secret));
        this.expirationMillis = expirationMillis;
    }

    /**
     * Mint a signed JWT for the given admin username.
     *
     * @return the compact token string, suitable for an {@code Authorization: Bearer <token>} header.
     */
    public String generateToken(String username) {
        Instant now = Instant.now();
        Instant expiresAt = now.plusMillis(expirationMillis);
        return Jwts.builder()
                .subject(username)
                .claim(ROLE_CLAIM, ROLE_ADMIN)
                .issuedAt(Date.from(now))
                .expiration(Date.from(expiresAt))
                .signWith(signingKey)
                .compact();
    }

    /** Extract the username (JWT subject) from a verified token, or throw. */
    public String extractUsername(String token) {
        return parse(token).getSubject();
    }

    /** True iff the token is well-formed, correctly signed, and not expired. */
    public boolean isValid(String token) {
        try {
            parse(token);
            return true;
        } catch (JwtException | IllegalArgumentException e) {
            return false;
        }
    }

    /** The configured expiration, expressed as an absolute future {@link Instant}. */
    public Instant expirationForTokenIssuedNow() {
        return Instant.now().plusMillis(expirationMillis);
    }

    private Claims parse(String token) {
        return Jwts.parser()
                .verifyWith(signingKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    /**
     * Resolve {@code app.jwt.secret} into signing-key bytes for jjwt's
     * {@link Keys#hmacShaKeyFor}. We accept either a Base64-encoded secret or a plain
     * UTF-8 passphrase: try Base64 first, fall back to raw bytes. The default dev
     * placeholder in {@code application.yml} is plain text, while production can ship
     * a Base64 secret without any code change.
     */
    private static byte[] decodeSigningKeyBytes(String secret) {
        try {
            byte[] decoded = Decoders.BASE64.decode(secret);
            if (decoded.length > 0) {
                return decoded;
            }
        } catch (IllegalArgumentException ignored) {
            // Not valid Base64 — treat as a raw passphrase below.
        }
        return secret.getBytes(java.nio.charset.StandardCharsets.UTF_8);
    }
}
