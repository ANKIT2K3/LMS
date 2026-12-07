package com.lms.auth;

import com.lms.common.ApiResponse;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserAccountRepository userAccounts;
    private final JwtTokenProvider jwt;

    public AuthController(UserAccountRepository userAccounts, JwtTokenProvider jwt) {
        this.userAccounts = userAccounts;
        this.jwt = jwt;
    }

    @PostMapping("/login")
    public ApiResponse<LoginResponse> login(@RequestBody LoginRequest request) {
        UserAccount account = userAccounts.findByEmail(request.email())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid credentials"));

        if (!account.isActive()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Account is disabled");
        }

        // Dev: password == email. Replace with BCrypt check when real passwords are stored.
        if (!request.email().equals(request.password())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid credentials");
        }

        String token = jwt.generate(account.getEmail(), account.getRole().getCode());

        return ApiResponse.of("Login successful", new LoginResponse(
                account.getEmail(),
                account.getFullName(),
                account.getRole().getCode(),
                token));
    }

    public record LoginRequest(String email, String password) {}

    public record LoginResponse(String email, String fullName, String role, String token) {}
}
