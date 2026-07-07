package com.exabyting.esports.config;

import com.exabyting.esports.auth.AdminUserDetailsService;
import com.exabyting.esports.auth.JwtAuthFilter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfigurationSource;

/**
 * Spring Security wiring for the JWT-authenticated REST API.
 *
 * <p>Matchers below are written <em>without</em> the {@code /api} prefix because the
 * servlet context-path is {@code /api} (see {@code application.yml}); the container
 * strips it before Spring Security evaluates the path. So {@code /admin/**} matches
 * the runtime URL {@code /api/admin/**}, etc.
 *
 * <ul>
 *   <li>CSRF disabled — the API is stateless and consumed via bearer tokens, not cookies.</li>
 *   <li>CORS delegated to the existing {@link CorsConfigurationSource} bean from {@link CorsConfig}.</li>
 *   <li>{@code /health} and {@code /auth/**} are fully open; GET on {@code /public/**} is open;
 *       {@code /admin/**} requires {@code ROLE_ADMIN}; everything else requires authentication.</li>
 *   <li>Sessions are never created (STATELESS).</li>
 *   <li>{@link JwtAuthFilter} runs before Spring's {@code UsernamePasswordAuthenticationFilter}.</li>
 * </ul>
 *
 * <p>Two beans are exposed for other components: a {@link PasswordEncoder}
 * ({@link BCryptPasswordEncoder}) and the {@link AuthenticationManager} consumed by
 * {@code AuthService}.
 */
@Configuration
@EnableWebSecurity
public class SecurityConfig {

    private final JwtAuthFilter jwtAuthFilter;
    private final AdminUserDetailsService adminUserDetailsService;
    private final CorsConfigurationSource corsConfigurationSource;

    public SecurityConfig(
            JwtAuthFilter jwtAuthFilter,
            AdminUserDetailsService adminUserDetailsService,
            CorsConfigurationSource corsConfigurationSource
    ) {
        this.jwtAuthFilter = jwtAuthFilter;
        this.adminUserDetailsService = adminUserDetailsService;
        this.corsConfigurationSource = corsConfigurationSource;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .csrf(csrf -> csrf.disable())
                .cors(cors -> cors.configurationSource(corsConfigurationSource))
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/health").permitAll()
                        .requestMatchers("/auth/**").permitAll()
                        .requestMatchers(org.springframework.http.HttpMethod.GET, "/public/**").permitAll()
                        .requestMatchers("/admin/**").hasRole("ADMIN")
                        .anyRequest().authenticated()
                )
                .authenticationProvider(daoAuthenticationProvider())
                .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration configuration) throws Exception {
        return configuration.getAuthenticationManager();
    }

    @Bean
    public DaoAuthenticationProvider daoAuthenticationProvider() {
        DaoAuthenticationProvider provider = new DaoAuthenticationProvider();
        provider.setUserDetailsService(adminUserDetailsService);
        provider.setPasswordEncoder(passwordEncoder());
        return provider;
    }
}
