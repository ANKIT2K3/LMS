package com.lms.auth;





import lombok.RequiredArgsConstructor;

import java.util.HashSet;
import java.util.Optional;
import java.util.Set;

import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

// import com.project.lms.authen.dto.AuthResponse;
// import com.project.lms.authen.dto.LoginRequest;
// import com.project.lms.authen.dto.RegisterRequest;
// import com.project.lms.authen.models.Role;
// import com.project.lms.authen.models.User;
// import com.project.lms.authen.repo.UserRepo;
// import com.project.lms.authen.security.JwtService;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepo userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;


    public AuthResponse register(RegisterRequest req) {
    // if (req.role() == Role.ADMIN) {
    //     throw new IllegalArgumentException("Invalid role");
    // }

    String roleName = req.getRole().name().toLowerCase();
    Optional<User> existing = userRepository.findByEmail(req.getEmail());

    if (existing.isPresent()) {
        User user = existing.get();

        // Only the real owner (correct password) can add a role
        if (!passwordEncoder.matches(req.getPassword(), user.getPassword())) {
            throw new IllegalArgumentException(
                "This email is already registered. Enter your existing password to add the " + roleName + " role.");
        }
        if (user.getRoles().contains(req.getRole())) {
            throw new IllegalArgumentException("You are already registered as a " + roleName + ". Please log in.");
        }

        user.getRoles().add(req.getRole());
        userRepository.save(user);
        return toResponse(user, req.getRole());
    }

    User user = User.builder()
            .fullName(req.getFullName())
            .email(req.getEmail())
            .password(passwordEncoder.encode(req.getPassword()))
            .roles(new HashSet<>(Set.of(req.getRole())))
            .build();
    userRepository.save(user);
    return toResponse(user, req.getRole());
}

public AuthResponse login(LoginRequest req) {
    authenticationManager.authenticate(
            new UsernamePasswordAuthenticationToken(req.getEmail(), req.getPassword()));

    User user = userRepository.findByEmail(req.getEmail()).orElseThrow();

    if (!user.getRoles().contains(req.getRole())) {
        throw new IllegalArgumentException(
            "This account is not registered as a " + req.getRole().name().toLowerCase()
            + ". Register with the same email and password to add that role.");
    }
    return toResponse(user, req.getRole());
}

private AuthResponse toResponse(User user, Role activeRole) {
    String token = jwtService.generateToken(user, activeRole);
    AuthResponse response = new AuthResponse();
    response.setToken(token);
    response.setEmail(user.getEmail());
    response.setFullName(user.getFullName());
    response.setRole(activeRole);
    return response;
}
}

// package com.project.lms.authen.services;

// import com.project.lms.authen.dto.*;
// import com.project.lms.authen.models.Role;
// import com.project.lms.authen.models.User;
// import com.project.lms.authen.repo.UserRepo;
// import com.project.lms.authen.security.JwtService;
// import lombok.RequiredArgsConstructor;
// import org.springframework.security.authentication.AuthenticationManager;
// import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
// import org.springframework.security.crypto.password.PasswordEncoder;
// import org.springframework.stereotype.Service;

// import java.util.HashSet;
// import java.util.Optional;
// import java.util.Set;

// @Service
// @RequiredArgsConstructor 
// public class AuthService {

//     private final UserRepo userRepository;
//     private final PasswordEncoder passwordEncoder;
//     private final JwtService jwtService;
//     private final AuthenticationManager authenticationManager;

//     public AuthResponse register(RegisterRequest req) {

//         Optional<User> existing = userRepository.findByEmail(req.getEmail());

//         if (existing.isPresent()) {
//             User user = existing.get();

//             // Same email: only the real owner (correct password) gets in
//             if (!passwordEncoder.matches(req.getPassword(), user.getPassword())) {
//                 throw new IllegalArgumentException(
//                     "This email is already registered. Log in with your existing password.");
//             }

//             // Already has an account: make sure the chosen role is on it and log in
//             if (user.getRoles().add(req.getRole())) {
//                 userRepository.save(user);
//             }
//             return toResponse(user, req.getRole());
//         }

//         User user = User.builder()
//                 .fullName(req.getFullName())
//                 .email(req.getEmail())
//                 .password(passwordEncoder.encode(req.getPassword()))
//                 .roles(new HashSet<>(Set.of(req.getRole())))
//                 .build();
//         userRepository.save(user);
//         return toResponse(user, req.getRole());
//     }

//     public AuthResponse login(LoginRequest req) {

//         // Checks email + password. Throws BadCredentialsException if wrong.
//         authenticationManager.authenticate(
//                 new UsernamePasswordAuthenticationToken(req.getEmail(), req.getPassword()));

//         User user = userRepository.findByEmail(req.getEmail()).orElseThrow();

//         // Password is correct, so the account owner can use either role.
//         // Add the role the first time they pick it.
//         if (user.getRoles().add(req.getRole())) {
//             userRepository.save(user);
//         }

//         return toResponse(user, req.getRole());
//     }

//     private AuthResponse toResponse(User user, Role activeRole) {
//         String token = jwtService.generateToken(user, activeRole);
//         AuthResponse response = new AuthResponse();
//         response.setToken(token);
//         response.setEmail(user.getEmail());
//         response.setFullName(user.getFullName());
//         response.setRole(activeRole);
//         return response;
//     }
// }















//     public AuthResponse register(RegisterRequest req) {
//         if (userRepository.existsByEmail(req.getEmail())) {
//             throw new IllegalArgumentException("Email already registered");
//         }
//         //  Security: never let people self-register as ADMIN
//         // if (req.role() == Role.ADMIN) {
//         //     throw new IllegalArgumentException("Invalid role");
//         // }

//         User user = User.builder()
//                 .fullName(req.getFullName())
//                 .email(req.getEmail())
//                 .password(passwordEncoder.encode(req.getPassword()))
//                 .role(req.getRole())
//                 .build();
//         userRepository.save(user);

//         return toResponse(user);
//     }

//     // public AuthResponse login(LoginRequest req) {
//     //     // Step 2: Spring checks email + password. Throws BadCredentialsException if wrong.
//     //     authenticationManager.authenticate(
//     //             new UsernamePasswordAuthenticationToken(req.getEmail(), req.getPassword()));

//     //     User user = userRepository.findByEmail(req.getEmail()).orElseThrow();
//     //     return toResponse(user);
//     // }

//     public AuthResponse login(LoginRequest req) {
//     try {
//         authenticationManager.authenticate(
//                 new UsernamePasswordAuthenticationToken(req.getEmail(), req.getPassword()));
//     } catch (Exception e) {
//         System.out.println("LOGIN FAILED: " + e.getClass().getName() + " -> " + e.getMessage());
//         throw e;
//     }

//     User user = userRepository.findByEmail(req.getEmail()).orElseThrow();
//     return toResponse(user);
// }

//     private AuthResponse toResponse(User user) {
//         String token = jwtService.generateToken(user);  // Step 3
//         AuthResponse response = new AuthResponse();
//         response.setToken(token);
//         response.setEmail(user.getEmail());
//         response.setFullName(user.getFullName());
//         response.setRole(user.getRole());
//         return response;
//     }
// }