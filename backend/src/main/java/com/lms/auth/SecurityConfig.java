package com.lms.auth;

import java.util.List;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.web.SecurityFilterChain;

@Configuration(proxyBeanMethods = false)
public class SecurityConfig {

    private final UserAccountRepository userAccounts;

    public SecurityConfig(UserAccountRepository userAccounts) {
        this.userAccounts = userAccounts;
    }

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        return http
                .csrf(csrf -> csrf.disable())          // disable for REST API testing
                .authorizeHttpRequests(requests -> requests
                        .requestMatchers(HttpMethod.GET, "/api/health").permitAll()
                        .requestMatchers(
                                "/docs",
                                "/swagger-ui.html",
                                "/swagger-ui/**",
                                "/v3/api-docs",
                                "/v3/api-docs/**"
                        ).permitAll()
                        .anyRequest().authenticated())
                .httpBasic(Customizer.withDefaults())
                .build();
    }

    @Bean
    UserDetailsService userDetailsService() {
        return username -> {
            UserAccount account = userAccounts.findByEmail(username)
                    .orElseThrow(() -> new UsernameNotFoundException("User not found: " + username));
            UserDetails details = org.springframework.security.core.userdetails.User
                    .withUsername(account.getEmail())
                    .password("{noop}" + account.getEmail()) // placeholder — replace with real password field
                    .authorities(List.of(new SimpleGrantedAuthority("ROLE_" + account.getRole().getCode())))
                    .build();
            // Attach the domain object as the principal via a wrapper
            return new LmsUserDetails(details, account);
        };
    }
}
