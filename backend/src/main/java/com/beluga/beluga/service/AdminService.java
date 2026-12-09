package com.beluga.beluga.service;

import com.beluga.beluga.domain.entity.Course;
import com.beluga.beluga.domain.entity.CourseProvider;
import com.beluga.beluga.domain.entity.PlatformKick;
import com.beluga.beluga.domain.entity.Student;
import com.beluga.beluga.domain.entity.User;
import com.beluga.beluga.domain.enums.AccountStatus;
import com.beluga.beluga.domain.enums.ApprovalStatus;
import com.beluga.beluga.domain.enums.CourseStatus;
import com.beluga.beluga.domain.enums.EnrollmentStatus;
import com.beluga.beluga.dto.AdminDtos;
import com.beluga.beluga.dto.CommonDtos;
import com.beluga.beluga.dto.ProviderDtos;
import com.beluga.beluga.dto.StudentDtos;
import com.beluga.beluga.exception.ApiException;
import com.beluga.beluga.repository.CourseProviderRepository;
import com.beluga.beluga.repository.CourseRepository;
import com.beluga.beluga.repository.CourseReviewRepository;
import com.beluga.beluga.repository.EnrollmentRepository;
import com.beluga.beluga.repository.PlatformKickRepository;
import com.beluga.beluga.repository.RefreshTokenRepository;
import com.beluga.beluga.repository.StudentRepository;
import com.beluga.beluga.repository.UserRepository;
import com.beluga.beluga.security.CurrentUserService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AdminService {

    private final CurrentUserService currentUserService;
    private final UserRepository userRepository;
    private final StudentRepository studentRepository;
    private final CourseProviderRepository providerRepository;
    private final CourseRepository courseRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final CourseReviewRepository reviewRepository;
    private final PlatformKickRepository platformKickRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final DtoMapper mapper;

    @Transactional(readOnly = true)
    public List<AdminDtos.AdminProviderSnapshotDto> listActiveProviders() {
        currentUserService.requireAdmin();
        return providerRepository.findByUserStatus(AccountStatus.ACTIVE).stream()
                .filter(p -> p.getApprovalStatus() == ApprovalStatus.APPROVED)
                .map(p -> getProviderSnapshot(p.getUserId()))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<AdminDtos.AdminStudentDetailDto> listActiveStudents() {
        currentUserService.requireAdmin();
        return studentRepository.findByUserStatus(AccountStatus.ACTIVE).stream()
                .map(s -> getStudentDetail(s.getUserId()))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<AdminDtos.PendingProviderDto> listPendingProviders() {
        currentUserService.requireAdmin();
        return providerRepository.findByApprovalStatus(ApprovalStatus.PENDING_REVIEW).stream()
                .map(p -> new AdminDtos.PendingProviderDto(mapper.toProviderProfileDto(p), p.getCreatedAt()))
                .toList();
    }

    @Transactional(readOnly = true)
    public AdminDtos.PendingProviderDto getPendingProvider(Long providerId) {
        currentUserService.requireAdmin();
        CourseProvider provider = providerRepository.findById(providerId)
                .orElseThrow(() -> ApiException.notFound("Provider not found."));
        return new AdminDtos.PendingProviderDto(mapper.toProviderProfileDto(provider), provider.getCreatedAt());
    }

    @Transactional
    public ProviderDtos.ProviderProfileDto approveProvider(Long providerId) {
        User admin = currentUserService.requireAdmin();
        CourseProvider provider = providerRepository.findById(providerId)
                .orElseThrow(() -> ApiException.notFound("Provider not found."));
        provider.setApprovalStatus(ApprovalStatus.APPROVED);
        provider.setApprovedBy(admin.getId());
        provider.setApprovedAt(Instant.now());
        provider.setRejectedBy(null);
        provider.setRejectedAt(null);
        provider.setRejectionReason(null);

        User user = provider.getUser();
        user.setStatus(AccountStatus.ACTIVE);
        userRepository.save(user);
        return mapper.toProviderProfileDto(providerRepository.save(provider));
    }

    @Transactional
    public ProviderDtos.ProviderProfileDto rejectProvider(Long providerId, String reason) {
        User admin = currentUserService.requireAdmin();
        if (reason == null || reason.isBlank()) {
            throw ApiException.badRequest("Rejection reason is required.");
        }
        CourseProvider provider = providerRepository.findById(providerId)
                .orElseThrow(() -> ApiException.notFound("Provider not found."));
        provider.setApprovalStatus(ApprovalStatus.REJECTED);
        provider.setApprovedBy(null);
        provider.setApprovedAt(null);
        provider.setRejectedBy(admin.getId());
        provider.setRejectedAt(Instant.now());
        provider.setRejectionReason(reason.trim());

        User user = provider.getUser();
        user.setStatus(AccountStatus.REJECTED);
        userRepository.save(user);
        refreshTokenRepository.revokeAllActiveForUser(user.getId(), Instant.now());
        return mapper.toProviderProfileDto(providerRepository.save(provider));
    }

    @Transactional(readOnly = true)
    public List<AdminDtos.KickedProviderDto> listKickedProviders() {
        currentUserService.requireAdmin();
        return providerRepository.findByUserStatus(AccountStatus.KICKED).stream()
                .map(p -> {
                    PlatformKick kick = platformKickRepository
                            .findTopByTargetUserIdAndRestoredAtIsNullOrderByKickedAtDesc(p.getUserId())
                            .orElse(null);
                    return new AdminDtos.KickedProviderDto(
                            String.valueOf(p.getUserId()),
                            p.getName(),
                            p.getOwnerName(),
                            kick != null ? kick.getKickedAt() : p.getUpdatedAt(),
                            kick != null ? String.valueOf(kick.getKickedByAdminId()) : null,
                            kick != null ? kick.getReason() : "Removed by admin"
                    );
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public List<AdminDtos.KickedStudentDto> listKickedStudents() {
        currentUserService.requireAdmin();
        return studentRepository.findByUserStatus(AccountStatus.KICKED).stream()
                .map(s -> {
                    PlatformKick kick = platformKickRepository
                            .findTopByTargetUserIdAndRestoredAtIsNullOrderByKickedAtDesc(s.getUserId())
                            .orElse(null);
                    return new AdminDtos.KickedStudentDto(
                            String.valueOf(s.getUserId()),
                            s.getFullName(),
                            kick != null ? kick.getKickedAt() : s.getUpdatedAt(),
                            kick != null ? String.valueOf(kick.getKickedByAdminId()) : null,
                            kick != null ? kick.getReason() : "Removed by admin"
                    );
                })
                .toList();
    }

    @Transactional
    public void kickProvider(Long providerId, String reason) {
        User admin = currentUserService.requireAdmin();
        if (reason == null || reason.isBlank()) {
            throw ApiException.badRequest("Kick reason is required.");
        }
        CourseProvider provider = providerRepository.findById(providerId)
                .orElseThrow(() -> ApiException.notFound("Provider not found."));
        User targetUser = provider.getUser();
        targetUser.setStatus(AccountStatus.KICKED);
        userRepository.save(targetUser);
        refreshTokenRepository.revokeAllActiveForUser(targetUser.getId(), Instant.now());

        platformKickRepository.save(PlatformKick.builder()
                .targetUser(targetUser)
                .kickedByAdminId(admin.getId())
                .reason(reason.trim())
                .build());

        List<Course> courses = courseRepository.findByProviderUserId(providerId);
        for (Course course : courses) {
            course.setStatus(CourseStatus.SUSPENDED_UNTRUSTED_PROVIDER);
        }
        courseRepository.saveAll(courses);
    }

    @Transactional
    public void restoreProvider(Long providerId) {
        User admin = currentUserService.requireAdmin();
        CourseProvider provider = providerRepository.findById(providerId)
                .orElseThrow(() -> ApiException.notFound("Provider not found."));
        User targetUser = provider.getUser();
        targetUser.setStatus(AccountStatus.ACTIVE);
        userRepository.save(targetUser);

        platformKickRepository.findTopByTargetUserIdAndRestoredAtIsNullOrderByKickedAtDesc(providerId)
                .ifPresent(kick -> {
                    kick.setRestoredAt(Instant.now());
                    kick.setRestoredByAdminId(admin.getId());
                    platformKickRepository.save(kick);
                });

        List<Course> courses = courseRepository.findByProviderUserId(providerId);
        for (Course course : courses) {
            if (course.getStatus() == CourseStatus.SUSPENDED_UNTRUSTED_PROVIDER) {
                course.setStatus(CourseStatus.AVAILABLE);
            }
        }
        courseRepository.saveAll(courses);
    }

    @Transactional
    public void kickStudent(Long studentId, String reason) {
        User admin = currentUserService.requireAdmin();
        if (reason == null || reason.isBlank()) {
            throw ApiException.badRequest("Kick reason is required.");
        }
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> ApiException.notFound("Student not found."));
        User targetUser = student.getUser();
        targetUser.setStatus(AccountStatus.KICKED);
        userRepository.save(targetUser);
        refreshTokenRepository.revokeAllActiveForUser(targetUser.getId(), Instant.now());

        platformKickRepository.save(PlatformKick.builder()
                .targetUser(targetUser)
                .kickedByAdminId(admin.getId())
                .reason(reason.trim())
                .build());
    }

    @Transactional
    public void restoreStudent(Long studentId) {
        User admin = currentUserService.requireAdmin();
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> ApiException.notFound("Student not found."));
        User targetUser = student.getUser();
        targetUser.setStatus(AccountStatus.ACTIVE);
        userRepository.save(targetUser);

        platformKickRepository.findTopByTargetUserIdAndRestoredAtIsNullOrderByKickedAtDesc(studentId)
                .ifPresent(kick -> {
                    kick.setRestoredAt(Instant.now());
                    kick.setRestoredByAdminId(admin.getId());
                    platformKickRepository.save(kick);
                });
    }

    @Transactional(readOnly = true)
    public CommonDtos.PaginatedResponse<StudentDtos.StudentProfileDto> listStudents(String search, int page, int size) {
        currentUserService.requireAdmin();
        int safePage = Math.max(0, page - 1);
        int safeSize = Math.min(Math.max(1, size), 100);
        Page<StudentDtos.StudentProfileDto> result = studentRepository.searchStudents(
                null,
                search != null && !search.isBlank() ? search.trim() : null,
                PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "createdAt"))
        ).map(mapper::toStudentProfileDto);
        return CommonDtos.PaginatedResponse.from(result);
    }

    @Transactional(readOnly = true)
    public AdminDtos.AdminStudentDetailDto getStudentDetail(Long studentId) {
        User requester = currentUserService.requireAuthenticatedUser();
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> ApiException.notFound("Student not found."));
        switch (requester.getRole()) {
            case ADMIN -> {}
            case COURSE_PROVIDER -> {
                boolean enrolledInProviderCourse = enrollmentRepository
                        .existsByStudentUserIdAndCourseProviderUserId(studentId, requester.getId());
                if (!enrolledInProviderCourse) {
                    throw ApiException.forbidden("FORBIDDEN_STUDENT", "You can only view students enrolled in your courses.");
                }
            }
            case STUDENT -> {
                if (!requester.getId().equals(studentId)) {
                    throw ApiException.forbidden("FORBIDDEN_STUDENT", "You can only view your own profile.");
                }
            }
        }
        List<StudentDtos.StudentEnrollmentDto> enrollments = enrollmentRepository.findByStudentUserId(studentId).stream()
                .map(mapper::toEnrollmentDto)
                .toList();
        return new AdminDtos.AdminStudentDetailDto(
                mapper.toStudentProfileDto(student),
                student.getCreatedAt(),
                student.getUpdatedAt(),
                enrollments
        );
    }

    @Transactional(readOnly = true)
    public List<StudentDtos.StudentEnrollmentDto> getStudentEnrollments(Long studentId, EnrollmentStatus status) {
        currentUserService.requireAdmin();
        return (status == null
                ? enrollmentRepository.findByStudentUserId(studentId)
                : enrollmentRepository.findByStudentUserIdAndStatus(studentId, status))
                .stream()
                .map(mapper::toEnrollmentDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public AdminDtos.AdminProviderSnapshotDto getProviderSnapshot(Long providerId) {
        CourseProvider p = providerRepository.findById(providerId)
                .orElseThrow(() -> ApiException.notFound("Provider not found."));
        List<Course> courses = courseRepository.findByProviderUserId(providerId);
        long running = courses.stream().filter(c -> c.getStatus() == CourseStatus.AVAILABLE).count();
        long discontinued = courses.stream().filter(c -> c.getStatus() == CourseStatus.DISCONTINUED).count();
        long enlisted = courses.stream().mapToLong(c -> enrollmentRepository.countByCourseId(c.getId())).sum();
        double avgRating = reviewRepository.averageRatingForProvider(providerId);
        return new AdminDtos.AdminProviderSnapshotDto(
                mapper.toProviderProfileDto(p),
                running,
                discontinued,
                Math.round(avgRating * 10.0) / 10.0,
                enlisted,
                p.getCreatedAt()
        );
    }

    @Transactional(readOnly = true)
    public List<ProviderDtos.CourseDto> getProviderCourses(Long providerId, CourseStatus status) {
        List<Course> courses = status == null
                ? courseRepository.findByProviderUserId(providerId)
                : courseRepository.findByProviderUserIdAndStatus(providerId, status);
        return courses.stream().map(mapper::toCourseDto).toList();
    }
}
