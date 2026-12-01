package com.lms.auth;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import org.hibernate.annotations.Immutable;

@Entity
@Immutable
@Getter
@Table(name = "roles")
public class AccountRole {
    @Id
    @Column(name = "role_id")
    private Long id;

    @Column(name = "role_code", nullable = false, length = 50)
    private String code;

    protected AccountRole() {
    }
}
