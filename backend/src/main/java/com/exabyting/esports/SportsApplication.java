package com.exabyting.esports;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * Entry point for the Exa E-Sports Tournament backend.
 *
 * <p>All feature code lives under {@code com.exabyting.esports.*} sub-packages:
 * {@code config}, {@code auth}, {@code common}, {@code tournament}, {@code player},
 * {@code group}, {@code match}, {@code goal}, {@code standings}, {@code knockout},
 * {@code fixture}, {@code result}, {@code stats}, {@code upload}.
 */
@SpringBootApplication
public class SportsApplication {

    public static void main(String[] args) {
        SpringApplication.run(SportsApplication.class, args);
    }
}
