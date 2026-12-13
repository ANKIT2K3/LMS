package com.lms.auth;


import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;


@Data 
public class LoginRequest {
    
    @NotBlank @Email String email;

    @NotBlank String password;

    @NotNull Role role;
}
