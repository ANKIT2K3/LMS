package com.lms.auth;

import java.util.Collection;
import java.util.List;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

/** The account and the single role selected for this sign-in. */
public class LmsUserDetails implements UserDetails {

    private final User account;
    private final Role activeRole;

    public LmsUserDetails(User account, Role activeRole) {
        this.account = account;
        this.activeRole = activeRole;
    }

    public User getAccount() {
        return account;
    }

    public Role getActiveRole() {
        return activeRole;
    }

    @Override public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(new SimpleGrantedAuthority("ROLE_" + activeRole.name()));
    }
    @Override public String getPassword() { return account.getPassword(); }
    @Override public String getUsername() { return account.getUsername(); }
    @Override public boolean isAccountNonExpired() { return account.isAccountNonExpired(); }
    @Override public boolean isAccountNonLocked() { return account.isAccountNonLocked(); }
    @Override public boolean isCredentialsNonExpired() { return account.isCredentialsNonExpired(); }
    @Override public boolean isEnabled() { return account.isEnabled(); }
}
