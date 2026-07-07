package com.exabyting.esports.auth;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Ensures at least one admin account exists after Flyway runs.
 *
 * <p>If the {@code admin_user} table is empty, a single admin is inserted using
 * {@code app.admin.bootstrap.{username,password}} (env-overridable). The password is
 * BCrypt-hashed before persisting — it is never stored plaintext.
 *
 * <p>The {@code V2__seed_admin.sql} migration also seeds a default admin; when that
 * migration has run, the table is non-empty and this runner is a no-op. The runner
 * exists primarily for environments that skip the seed migration or wipe the table.
 */
@Component
public class BootstrapAdminRunner implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(BootstrapAdminRunner.class);

    private final AdminUserRepository adminUserRepository;
    private final PasswordEncoder passwordEncoder;
    private final String bootstrapUsername;
    private final String bootstrapPassword;

    public BootstrapAdminRunner(
            AdminUserRepository adminUserRepository,
            PasswordEncoder passwordEncoder,
            @Value("${app.admin.bootstrap.username:admin}") String bootstrapUsername,
            @Value("${app.admin.bootstrap.password:admin123}") String bootstrapPassword
    ) {
        this.adminUserRepository = adminUserRepository;
        this.passwordEncoder = passwordEncoder;
        this.bootstrapUsername = bootstrapUsername;
        this.bootstrapPassword = bootstrapPassword;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (adminUserRepository.count() > 0) {
            return;
        }
        AdminUser admin = new AdminUser();
        admin.setUsername(bootstrapUsername);
        admin.setEmail(null);
        admin.setPasswordHash(passwordEncoder.encode(bootstrapPassword));
        adminUserRepository.save(admin);
        log.warn("Bootstrapped default admin '{}' from app.admin.bootstrap.* — change this password immediately.",
                bootstrapUsername);
    }
}
