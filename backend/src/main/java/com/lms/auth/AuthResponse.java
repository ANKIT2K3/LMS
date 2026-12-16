package com.lms.auth;


import lombok.Data;

@Data 
public class AuthResponse {

    String token;

    String email;

    String fullName;

    Role role;
}
