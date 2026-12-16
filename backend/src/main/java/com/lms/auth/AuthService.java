package com.lms.auth;

import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuthService {
    private final UserRepo users;
    private final AccountRoleRepository roles;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String email = request.getEmail().trim();
        if (users.existsByEmail(email)) {
            throw new IllegalArgumentException("This email is already registered. Please log in or contact your LMS administrator.");
        }
        User user = new User();
        user.setFullName(request.getFullName().trim());
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole(roles.findByCode(request.getRole().name()).orElseThrow());
        users.save(user);
        return response(user, request.getRole());
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        String email = request.getEmail().trim();
        authenticationManager.authenticate(new UsernamePasswordAuthenticationToken(email, request.getPassword()));
        User user = users.findByEmail(email).orElseThrow();
        if (!user.getRole().getCode().equals(request.getRole().name())) {
            throw new IllegalArgumentException("This account is not registered as a " + request.getRole().name().toLowerCase() + ".");
        }
        return response(user, request.getRole());
    }

    private AuthResponse response(User user, Role role) {
        AuthResponse response = new AuthResponse();
        response.setToken(jwtService.generateToken(user, role));
        response.setEmail(user.getEmail());
        response.setFullName(user.getFullName());
        response.setRole(role);
        return response;
    }
}
