package com.lms.auth;

import java.util.Collection;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

/**
 * Wraps Spring's UserDetails so that @AuthenticationPrincipal can resolve
 * to our UserAccount domain object via the AuthenticationPrincipalArgumentResolver.
 */
public class LmsUserDetails implements UserDetails {

    private final UserDetails delegate;
    private final UserAccount account;

    public LmsUserDetails(UserDetails delegate, UserAccount account) {
        this.delegate = delegate;
        this.account = account;
    }

    public UserAccount getAccount() {
        return account;
    }

    @Override public Collection<? extends GrantedAuthority> getAuthorities() { return delegate.getAuthorities(); }
    @Override public String getPassword()  { return delegate.getPassword(); }
    @Override public String getUsername()  { return delegate.getUsername(); }
    @Override public boolean isAccountNonExpired()   { return delegate.isAccountNonExpired(); }
    @Override public boolean isAccountNonLocked()    { return delegate.isAccountNonLocked(); }
    @Override public boolean isCredentialsNonExpired() { return delegate.isCredentialsNonExpired(); }
    @Override public boolean isEnabled()   { return account.isActive(); }
}
