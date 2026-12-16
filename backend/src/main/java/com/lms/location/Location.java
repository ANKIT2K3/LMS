package com.lms.location;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import org.hibernate.annotations.Immutable;

@Entity
@Immutable
@Getter
@Table(name = "locations")
public class Location {
    @Id
    @Column(name = "location_id")
    private Long id;

    @Column(name = "location_name", nullable = false, length = 150)
    private String name;

    @Column(nullable = false)
    private String address;

    @Column(name = "city_name", nullable = false, length = 20)
    private String cityName;

    @Column(name = "is_active", nullable = false)
    private boolean active;

    protected Location() {
    }
}
