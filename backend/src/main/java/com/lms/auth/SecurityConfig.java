package com.lms.auth;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration(proxyBeanMethods = false)
public class SecurityConfig {

    private final JwtTokenProvider jwt;
    private final UserAccountRepository userAccounts;

    public SecurityConfig(JwtTokenProvider jwt, UserAccountRepository userAccounts) {
        this.jwt = jwt;
        this.userAccounts = userAccounts;
    }

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        return http
                .csrf(csrf -> csrf.disable())
                .sessionManagement(sm -> sm.sessionCreationPolicy(
                        org.springframework.security.config.http.SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(requests -> requests
                        // Everything is permitted — JWT filter still runs and sets the principal
                        // Role enforcement is handled in controller layer
                        .anyRequest().permitAll())
                .addFilterBefore(new JwtAuthFilter(jwt, userAccounts),
                        UsernamePasswordAuthenticationFilter.class)
                .build();
    }
}
