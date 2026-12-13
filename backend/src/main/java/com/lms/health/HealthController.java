package com.lms.health;

import com.lms.common.ApiResponse;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class HealthController {

    @GetMapping("/")
    public ApiResponse<String> root() {
        return ApiResponse.of("Backend is reachable", "UP");
    }

    @GetMapping("/api/health")
    public ApiResponse<String> health() {
        return ApiResponse.of("Service is up and running", "UP");
    }
}
