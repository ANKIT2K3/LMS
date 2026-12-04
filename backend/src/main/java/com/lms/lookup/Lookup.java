package com.lms.lookup;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import org.hibernate.annotations.Immutable;

@Entity
@Immutable
@Getter
@Table(name = "lookups")
public class Lookup {
    @Id
    @Column(name = "lookup_id")
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "lookup_type_id", nullable = false)
    private LookupType type;

    @Column(name = "lookup_code", nullable = false, length = 50)
    private String code;

    @Column(name = "lookup_name", nullable = false, length = 100)
    private String name;

    protected Lookup() {
    }
}
