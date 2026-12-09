package com.beluga.beluga.repository;

import com.beluga.beluga.domain.entity.Student;
import com.beluga.beluga.domain.enums.AccountStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface StudentRepository extends JpaRepository<Student, Long> {

    @Query("""
            SELECT s FROM Student s
            WHERE (:status IS NULL OR s.user.status = :status)
              AND (:search IS NULL OR LOWER(s.fullName) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(s.user.email) LIKE LOWER(CONCAT('%', :search, '%')))
            """)
    Page<Student> searchStudents(
            @Param("status") AccountStatus status,
            @Param("search") String search,
            Pageable pageable
    );

    Optional<Student> findByPublicId(String publicId);

    List<Student> findByUserStatus(AccountStatus status);
}
