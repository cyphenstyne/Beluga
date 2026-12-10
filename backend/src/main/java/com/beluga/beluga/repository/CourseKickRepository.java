package com.beluga.beluga.repository;

import com.beluga.beluga.domain.entity.CourseKick;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CourseKickRepository extends JpaRepository<CourseKick, Long> {
    Optional<CourseKick> findTopByEnrollmentIdOrderByKickedAtDesc(Long enrollmentId);
    List<CourseKick> findByEnrollmentIdInOrderByKickedAtDesc(List<Long> enrollmentIds);
}
