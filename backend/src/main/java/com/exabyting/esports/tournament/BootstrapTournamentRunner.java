package com.exabyting.esports.tournament;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

/**
 * Ensures exactly one {@link Tournament} row exists after Flyway runs.
 *
 * <p>Inserts a single DRAFT "Exa E-Sports World Cup" tournament if the table is
 * empty. Mirrors the {@code BootstrapAdminRunner} pattern from the auth module.
 */
@Component
@Order(20)
public class BootstrapTournamentRunner implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(BootstrapTournamentRunner.class);
    private static final String DEFAULT_NAME = "Exa E-Sports World Cup";

    private final TournamentRepository repository;

    public BootstrapTournamentRunner(TournamentRepository repository) {
        this.repository = repository;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (repository.count() > 0) {
            return;
        }
        Tournament tournament = new Tournament(DEFAULT_NAME);
        repository.save(tournament);
        log.info("Bootstrapped default tournament '{}' (DRAFT).", DEFAULT_NAME);
    }
}
