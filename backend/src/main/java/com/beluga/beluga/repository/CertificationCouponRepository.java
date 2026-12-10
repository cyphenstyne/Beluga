package com.beluga.beluga.repository;

import com.beluga.beluga.domain.entity.CertificationCoupon;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CertificationCouponRepository extends JpaRepository<CertificationCoupon, Long> {
    List<CertificationCoupon> findByStudentUserId(Long studentId);
    boolean existsBySourceEnrollmentId(Long sourceEnrollmentId);
    Optional<CertificationCoupon> findBySourceEnrollmentId(Long sourceEnrollmentId);
    List<CertificationCoupon> findBySourceEnrollmentIdIn(List<Long> enrollmentIds);
    Optional<CertificationCoupon> findByIdAndStudentUserId(Long id, Long studentId);
    Optional<CertificationCoupon> findByCodeIgnoreCaseAndStudentUserId(String code, Long studentId);
}
