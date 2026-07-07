package com.exabyting.esports.group;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/**
 * Spring Data JPA repository for {@link GroupTable}.
 */
@Repository
public interface GroupRepository extends JpaRepository<GroupTable, Long> {

    /** All groups ordered by {@code order_idx} ascending. */
    List<GroupTable> findAllByOrderByOrderIdxAsc();

    /** Lookup by name (unique within a tournament). */
    Optional<GroupTable> findByName(String name);

    /** All groups belonging to a tournament. */
    List<GroupTable> findByTournamentId(Long tournamentId);

    /** Groups belonging to a tournament, ordered for display. */
    List<GroupTable> findByTournamentIdOrderByOrderIdxAsc(Long tournamentId);
}
