package com.exabyting.esports.player;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/**
 * Spring Data JPA repository for {@link Player}.
 */
@Repository
public interface PlayerRepository extends JpaRepository<Player, Long> {

    /** All players assigned to a given group. */
    List<Player> findByGroupId(Long groupId);

    /** All players currently holding a given cached status. */
    List<Player> findByStatus(PlayerStatus status);

    /** The single player with the most points (used for dashboard "current leader"). */
    Optional<Player> findFirstByOrderByPointsDesc();
}
