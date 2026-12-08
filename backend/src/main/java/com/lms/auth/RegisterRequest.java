package com.lms.auth;




import jakarta.validation.constraints.Email;
// import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data 
public class RegisterRequest {

    @NotBlank 
    String fullName;

    @Email 
    @NotBlank 
    String email;

    @Size  (min = 10)
    @NotBlank 
    String password;

    @NotNull 
    Role role;
}
