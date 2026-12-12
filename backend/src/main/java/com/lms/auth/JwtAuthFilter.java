package com.lms.auth;


import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;


import java.io.IOException;
import java.util.List;

@Component
@RequiredArgsConstructor
public class JwtAuthFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final UserDetailsService userDetailsService;

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain chain) throws ServletException, IOException {

        String header = request.getHeader("Authorization");

        // No token? Skip. Security rules later decide if the endpoint needs one.
        if (header == null || !header.startsWith("Bearer ")) {
            chain.doFilter(request, response);
            return;
        }

        String token = header.substring(7); // remove "Bearer "

        try {
    String email = jwtService.extractUsername(token);

    if (email != null && SecurityContextHolder.getContext().getAuthentication() == null) {
        User user = (User) userDetailsService.loadUserByUsername(email);
        Role activeRole = Role.valueOf(jwtService.extractRole(token));

        // the token's role must still be one the user actually has
        if (jwtService.isTokenValid(token, user) && user.getRoles().contains(activeRole)) {
            var authToken = new UsernamePasswordAuthenticationToken(
                    new LmsUserDetails(user, user), null,
                    List.of(new SimpleGrantedAuthority("ROLE_" + activeRole.name())));
            authToken.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
            SecurityContextHolder.getContext().setAuthentication(authToken);
        }
    }
} catch (Exception e) {
    // invalid token: stay unauthenticated
}

        // try {
        //     String email = jwtService.extractUsername(token);

        //     if (email != null && SecurityContextHolder.getContext().getAuthentication() == null) {
        //         UserDetails user = userDetailsService.loadUserByUsername(email);

        //         if (jwtService.isTokenValid(token, user)) {
        //             var authToken = new UsernamePasswordAuthenticationToken(
        //                     user, null, user.getAuthorities());
        //             authToken.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
        //             // This line is "User authenticated" (step 7)
        //             SecurityContextHolder.getContext().setAuthentication(authToken);
        //         }
        //     }
        // } catch (Exception e) {
        //     // invalid/expired/tampered token: leave unauthenticated, Spring returns 401
        // }

        chain.doFilter(request, response);
    }
}
