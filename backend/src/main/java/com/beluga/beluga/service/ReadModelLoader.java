package com.beluga.beluga.service;

import com.beluga.beluga.domain.entity.CertificationCoupon;
import com.beluga.beluga.domain.entity.Course;
import com.beluga.beluga.domain.entity.CourseKick;
import com.beluga.beluga.domain.entity.CourseRejoinRequest;
import com.beluga.beluga.domain.entity.Enrollment;
import com.beluga.beluga.domain.entity.StudentCertificate;
import com.beluga.beluga.domain.enums.EnrollmentStatus;
import com.beluga.beluga.domain.enums.RejoinRequestStatus;
import com.beluga.beluga.dto.ProviderDtos;
import com.beluga.beluga.dto.StudentDtos;
import com.beluga.beluga.repository.CertificationCouponRepository;
import com.beluga.beluga.repository.CourseKickRepository;
import com.beluga.beluga.repository.CourseRejoinRequestRepository;
import com.beluga.beluga.repository.CourseReviewRepository;
import com.beluga.beluga.repository.EnrollmentRepository;
import com.beluga.beluga.repository.StudentCertificateRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ReadModelLoader {

    private final CourseReviewRepository reviewRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final StudentCertificateRepository certificateRepository;
    private final CourseKickRepository courseKickRepository;
    private final CourseRejoinRequestRepository rejoinRequestRepository;
    private final CertificationCouponRepository couponRepository;
    private final DtoMapper mapper;

    @Transactional(readOnly = true)
    public List<ProviderDtos.CourseDto> mapCourses(List<Course> courses) {
        if (courses.isEmpty()) {
            return List.of();
        }
        List<Long> courseIds = courses.stream().map(Course::getId).toList();
        Map<Long, Double> ratingsByCourse = new HashMap<>();
        for (Object[] row : reviewRepository.averageRatingsByCourseIds(courseIds)) {
            ratingsByCourse.put((Long) row[0], ((Number) row[1]).doubleValue());
        }
        Map<Long, Long> countsByCourse = new HashMap<>();
        for (Object[] row : enrollmentRepository.countByCourseIds(courseIds)) {
            countsByCourse.put((Long) row[0], ((Number) row[1]).longValue());
        }
        return courses.stream()
                .map(c -> mapper.toCourseDto(
                        c,
                        new DtoMapper.CourseStats(
                                ratingsByCourse.getOrDefault(c.getId(), 0.0),
                                countsByCourse.getOrDefault(c.getId(), 0L)
                        )
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public ProviderDtos.CourseDto mapCourse(Course course) {
        double avgRating = reviewRepository.averageRatingForCourse(course.getId());
        long enlisted = enrollmentRepository.countByCourseId(course.getId());
        return mapper.toCourseDto(course, new DtoMapper.CourseStats(avgRating, enlisted));
    }

    @Transactional(readOnly = true)
    public List<StudentDtos.StudentEnrollmentDto> mapEnrollments(List<Enrollment> enrollments) {
        if (enrollments.isEmpty()) {
            return List.of();
        }
        List<Long> enrollmentIds = enrollments.stream().map(Enrollment::getId).toList();
        Long studentId = enrollments.get(0).getStudent().getUserId();

        Map<Long, StudentCertificate> certsByCourse = certificateRepository
                .findByStudentUserIdOrderByIssuedAtDesc(studentId).stream()
                .filter(c -> c.getCourse() != null)
                .collect(Collectors.toMap(c -> c.getCourse().getId(), c -> c, (a, b) -> a));

        List<Long> kickedEnrollmentIds = enrollments.stream()
                .filter(e -> e.getStatus() == EnrollmentStatus.KICKED)
                .map(Enrollment::getId)
                .toList();

        Map<Long, CourseKick> latestKickByEnrollment = new HashMap<>();
        Set<Long> rejoinRequestedIds = Set.of();
        if (!kickedEnrollmentIds.isEmpty()) {
            for (CourseKick kick : courseKickRepository.findByEnrollmentIdInOrderByKickedAtDesc(kickedEnrollmentIds)) {
                latestKickByEnrollment.putIfAbsent(kick.getEnrollment().getId(), kick);
            }
            rejoinRequestedIds = rejoinRequestRepository
                    .findByEnrollmentIdInAndStatus(kickedEnrollmentIds, RejoinRequestStatus.PENDING).stream()
                    .map(req -> req.getEnrollment().getId())
                    .collect(Collectors.toSet());
        }

        Map<Long, CertificationCoupon> couponByEnrollment = couponRepository
                .findBySourceEnrollmentIdIn(enrollmentIds).stream()
                .collect(Collectors.toMap(c -> c.getSourceEnrollment().getId(), c -> c, (a, b) -> a));

        Set<Long> finalRejoinIds = rejoinRequestedIds;
        return enrollments.stream()
                .map(e -> mapper.toEnrollmentDto(
                        e,
                        new DtoMapper.EnrollmentContext(
                                Optional.ofNullable(certsByCourse.get(e.getCourse().getId())),
                                Optional.ofNullable(latestKickByEnrollment.get(e.getId())),
                                finalRejoinIds.contains(e.getId()),
                                Optional.ofNullable(couponByEnrollment.get(e.getId()))
                        )
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public StudentDtos.StudentEnrollmentDto mapEnrollment(Enrollment enrollment) {
        return mapEnrollments(List.of(enrollment)).get(0);
    }
}
