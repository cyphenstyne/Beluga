package com.beluga.beluga.domain.entity;

import com.beluga.beluga.domain.enums.QualificationLevel;
import jakarta.persistence.AttributeOverride;
import jakarta.persistence.AttributeOverrides;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.MapsId;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OneToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Entity
@Table(name = "students")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Student {

    @Id
    private Long userId;

    @Column(unique = true, length = 42)
    private String publicId;

    @OneToOne(optional = false)
    @MapsId
    @JoinColumn(name = "user_id")
    private User user;

    @Column(nullable = false, length = 150)
    private String fullName;

    @Column(nullable = false)
    private LocalDate dateOfBirth;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private QualificationLevel lastQualification = QualificationLevel.UNDERGRAD;

    @Column(nullable = false, length = 20)
    private String primaryPhone;

    @Column(length = 20)
    private String secondaryPhone;

    @Column(nullable = false, length = 50)
    @Builder.Default
    private String employmentStatus = "STUDENT";

    @Column(length = 150)
    private String employer;

    @Column(length = 100)
    private String currentJobRole;

    @Embedded
    @AttributeOverrides({
            @AttributeOverride(name = "addressLine", column = @Column(name = "address_line", nullable = false)),
            @AttributeOverride(name = "city", column = @Column(name = "city", nullable = false, length = 100)),
            @AttributeOverride(name = "district", column = @Column(name = "district", nullable = false, length = 100)),
            @AttributeOverride(name = "state", column = @Column(name = "state", nullable = false, length = 100)),
            @AttributeOverride(name = "pincode", column = @Column(name = "pincode", nullable = false, length = 15))
    })
    private Address presentAddress;

    @Embedded
    @AttributeOverrides({
            @AttributeOverride(name = "addressLine", column = @Column(name = "perm_address_line")),
            @AttributeOverride(name = "city", column = @Column(name = "perm_city", length = 100)),
            @AttributeOverride(name = "district", column = @Column(name = "perm_district", length = 100)),
            @AttributeOverride(name = "state", column = @Column(name = "perm_state", length = 100)),
            @AttributeOverride(name = "pincode", column = @Column(name = "perm_pincode", length = 15))
    })
    private Address permanentAddress;

    @Builder.Default
    @Column(nullable = false)
    private boolean sameAsPresentAddress = true;

    @OneToMany(mappedBy = "student", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<StudentEducation> educations = new ArrayList<>();

    @ManyToMany
    @JoinTable(
            name = "student_target_roles",
            joinColumns = @JoinColumn(name = "student_id"),
            inverseJoinColumns = @JoinColumn(name = "role_id")
    )
    @Builder.Default
    private Set<CareerRole> targetRoles = new LinkedHashSet<>();

    @ManyToMany
    @JoinTable(
            name = "student_skills",
            joinColumns = @JoinColumn(name = "student_id"),
            inverseJoinColumns = @JoinColumn(name = "skill_id")
    )
    @Builder.Default
    private Set<Skill> skills = new LinkedHashSet<>();

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @Column(nullable = false)
    private Instant updatedAt;

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        if (this.publicId == null || this.publicId.isBlank()) {
            this.publicId = "S-" + UUID.randomUUID();
        }
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        this.updatedAt = Instant.now();
    }
}
