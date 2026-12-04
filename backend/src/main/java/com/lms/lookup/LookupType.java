package com.lms.lookup;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import org.hibernate.annotations.Immutable;

@Entity
@Immutable
@Getter
@Table(name = "lookup_types")
public class LookupType {
    @Id
    @Column(name = "lookup_type_id")
    private Long id;

    @Column(name = "type_code", nullable = false, length = 50)
    private String typeCode;

    protected LookupType() {
    }
}
