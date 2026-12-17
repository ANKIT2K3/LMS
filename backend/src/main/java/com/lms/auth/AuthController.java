package com.lms.auth;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest req) {
        return ResponseEntity.ok(authService.register(req));
    }

    @GetMapping("/roles")
    public List<Role> availableRoles(@AuthenticationPrincipal LmsUserDetails principal) {
        return authService.availableRoles(principal.getAccount());
    }

    @PostMapping("/switch-role")
    public AuthResponse switchRole(@AuthenticationPrincipal LmsUserDetails principal,
                                   @Valid @RequestBody SwitchRoleRequest request) {
        return authService.switchRole(principal, request.role());
    }

    public record SwitchRoleRequest(@NotNull Role role) {}

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest req) {
        return ResponseEntity.ok(authService.login(req));
    }
}
