package com.beluga.beluga.repository;

import com.beluga.beluga.domain.entity.CourseRejoinRequest;
import com.beluga.beluga.domain.enums.RejoinRequestStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CourseRejoinRequestRepository extends JpaRepository<CourseRejoinRequest, Long> {
    boolean existsByEnrollmentIdAndStatus(Long enrollmentId, RejoinRequestStatus status);
    List<CourseRejoinRequest> findByEnrollmentIdInAndStatus(List<Long> enrollmentIds, RejoinRequestStatus status);
    Optional<CourseRejoinRequest> findTopByEnrollmentIdOrderByRequestedAtDesc(Long enrollmentId);
}
