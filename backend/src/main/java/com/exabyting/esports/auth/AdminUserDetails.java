package com.exabyting.esports.auth;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.List;

/**
 * Spring Security {@link UserDetails} adapter over {@link AdminUser}.
 *
 * <p>Every admin is granted {@code ROLE_ADMIN}; this matches the {@code role}
 * claim stamped into the JWT by {@link JwtService} and the {@code hasRole('ADMIN')}
 * rule enforced in {@code SecurityConfig}.
 *
 * <p>Account-wide flags (non-expired, non-locked, credentials non-expired, enabled)
 * are all {@code true} — admins remain active until removed from {@code admin_user}.
 */
public class AdminUserDetails implements UserDetails {

    private static final String ROLE_ADMIN = "ROLE_ADMIN";

    private final AdminUser adminUser;
    private final Collection<? extends GrantedAuthority> authorities;

    public AdminUserDetails(AdminUser adminUser) {
        this.adminUser = adminUser;
        this.authorities = List.of(new SimpleGrantedAuthority(ROLE_ADMIN));
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return authorities;
    }

    @Override
    public String getPassword() {
        return adminUser.getPasswordHash();
    }

    @Override
    public String getUsername() {
        return adminUser.getUsername();
    }

    @Override
    public boolean isAccountNonExpired() {
        return true;
    }

    @Override
    public boolean isAccountNonLocked() {
        return true;
    }

    @Override
    public boolean isCredentialsNonExpired() {
        return true;
    }

    @Override
    public boolean isEnabled() {
        return true;
    }

    /** The wrapped entity — useful for services that need {@code id} or {@code email}. */
    public AdminUser getAdminUser() {
        return adminUser;
    }
}
