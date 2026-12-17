package com.lms.auth;

import java.util.Arrays;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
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
        String email = users.resolveEmail(request.getEmail().trim());
        Role role = request.getRole();
        User user = users.findByEmailForUpdate(email).orElse(null);
        if (user == null) {
            user = new User();
            user.setFullName(request.getFullName().trim());
            user.setEmail(email);
            user.setPassword(passwordEncoder.encode(request.getPassword()));
        } else {
            authenticate(email, request.getPassword());
            if (user.hasRole(role)) {
                throw new IllegalArgumentException("This role is already on your account. Please sign in.");
            }
        }

        user.getRoles().add(roles.findByCode(role.name()).orElseThrow());
        return response(users.save(user), role);
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        User user = authenticate(request.getEmail().trim(), request.getPassword());
        Role role = request.getRole();
        if (!user.hasRole(role)) {
            throw new IllegalArgumentException("This role is not on your account. Use Create account to add it with your current password.");
        }
        return response(user, role);
    }

    public List<Role> availableRoles(User user) {
        return Arrays.stream(Role.values()).filter(user::hasRole).toList();
    }

    public AuthResponse switchRole(LmsUserDetails principal, Role role) {
        User user = principal.getAccount();
        if (!user.hasRole(role)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This role is not on your account");
        }
        return response(user, role);
    }

    private User authenticate(String email, String password) {
        return (User) authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(email, password)).getPrincipal();
    }

    private AuthResponse response(User user, Role role) {
        AuthResponse response = new AuthResponse();
        response.setToken(jwtService.generateToken(user, role));
        response.setEmail(user.getEmail());
        response.setFullName(user.getFullName());
        response.setRole(role);
        response.setAvailableRoles(availableRoles(user));
        return response;
    }
}
