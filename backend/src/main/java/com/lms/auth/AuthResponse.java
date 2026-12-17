package com.lms.auth;


import java.util.List;
import lombok.Data;

@Data 
public class AuthResponse {

    String token;

    String email;

    String fullName;

    Role role;

    List<Role> availableRoles;
}
