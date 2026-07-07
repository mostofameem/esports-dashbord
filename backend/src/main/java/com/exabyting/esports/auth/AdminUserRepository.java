package com.exabyting.esports.auth;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

/**
 * JPA repository for {@link AdminUser}. The only custom lookup is
 * {@link #findByUsername(String)} used by the auth filter and login flow.
 */
public interface AdminUserRepository extends JpaRepository<AdminUser, Long> {

    Optional<AdminUser> findByUsername(String username);
}
