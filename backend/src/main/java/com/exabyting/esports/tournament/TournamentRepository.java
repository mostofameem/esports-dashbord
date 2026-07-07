package com.exabyting.esports.tournament;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/**
 * Spring Data JPA repository for {@link Tournament}.
 */
@Repository
public interface TournamentRepository extends JpaRepository<Tournament, Long> {

    /** First tournament in a given status (used to look up the active row). */
    Optional<Tournament> findFirstByStatus(TournamentStatus status);

    /** All tournaments ordered by id — for the admin dropdown selector. */
    List<Tournament> findAllByOrderByIdAsc();
}
