package com.lms.auth;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "roles")
@Getter
@NoArgsConstructor
public class AccountRole {
    @Id
    @Column(name = "role_id")
    private Long id;
    @Column(name = "role_code", nullable = false)
    private String code;
    @Column(name = "role_name", nullable = false)
    private String name;
}
