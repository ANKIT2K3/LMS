package com.lms.attendance;

import java.time.Clock;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class AttendanceConfig {

    @Bean
    public Clock clock() {
        return Clock.systemUTC();
    }
}
