package com.lms.auth;


import java.util.Collection;
// import java.util.List;
import java.util.Set;
import java.util.HashSet;

// import javax.annotation.processing.Generated;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Table;
import jakarta.validation.constraints.Min;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;


@Data 
@NoArgsConstructor 
@AllArgsConstructor 
@Entity 
@Table (name = "user_table")
@Builder 
public class User implements UserDetails {
 
    @Id 
    @GeneratedValue (strategy = GenerationType.IDENTITY)
    private Long id;


    @Column (nullable = false)
    private String fullName;

    @Column (unique = true, nullable = false)
    private String email;

    // @Min (value = 10)
    @Column (nullable = false)
    private String password;

    // @Enumerated (EnumType.STRING)
    // @Column (nullable = false)
    // private Role role;

    //   @Override
    // public Collection<? extends GrantedAuthority> getAuthorities() {
    //     // Spring's hasRole("TRAINER") looks for the authority "ROLE_TRAINER"
    //     return List.of(new SimpleGrantedAuthority("ROLE_" + role.name()));
    // }


    @ElementCollection (fetch = FetchType.EAGER)
    @CollectionTable (name = "user_roles", joinColumns = @JoinColumn(name = "user_id"))
    @Enumerated(EnumType.STRING)
    @Column(name = "role")
    @Builder.Default
    private Set<Role> roles = new HashSet<>();

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return roles.stream()
                .map(r -> new SimpleGrantedAuthority("ROLE_" + r.name()))
                .toList();
    }

    @Override public String getUsername() { return email; }
    @Override public boolean isAccountNonExpired() { return true; }
    @Override public boolean isAccountNonLocked() { return true; }
    @Override public boolean isCredentialsNonExpired() { return true; }
    @Override public boolean isEnabled() { return true; }

}

