package com.lms.session;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import org.hibernate.annotations.Immutable;

@Entity
@Immutable
@Getter
@Table(name = "session_materials")
public class SessionMaterial {

    @Id
    @Column(name = "material_id")
    private Long id;

    @Column(name = "session_id", nullable = false)
    private Long sessionId;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(name = "material_url", nullable = false, length = 500)
    private String materialUrl;

    @Column(name = "material_type", nullable = false, length = 20)
    private String materialType;

    @Column(name = "sort_order", nullable = false)
    private Integer sortOrder;

    protected SessionMaterial() {}
}
