package com.beluga.beluga.service;

import com.beluga.beluga.domain.entity.CareerRole;
import com.beluga.beluga.domain.entity.CertificationCoupon;
import com.beluga.beluga.domain.entity.Course;
import com.beluga.beluga.domain.entity.CourseKick;
import com.beluga.beluga.domain.entity.CourseRejoinRequest;
import com.beluga.beluga.domain.entity.CourseVideo;
import com.beluga.beluga.domain.entity.Enrollment;
import com.beluga.beluga.domain.entity.Skill;
import com.beluga.beluga.domain.entity.Student;
import com.beluga.beluga.domain.entity.StudentCertificate;
import com.beluga.beluga.domain.entity.StudentProject;
import com.beluga.beluga.domain.entity.StudentResume;
import com.beluga.beluga.domain.enums.CourseStatus;
import com.beluga.beluga.domain.enums.EnrollmentStatus;
import com.beluga.beluga.domain.enums.QualificationLevel;
import com.beluga.beluga.domain.enums.RejoinRequestStatus;
import com.beluga.beluga.dto.CommonDtos;
import com.beluga.beluga.dto.ProviderDtos;
import com.beluga.beluga.dto.StudentDtos;
import com.beluga.beluga.exception.ApiException;
import com.beluga.beluga.repository.CareerRoleRepository;
import com.beluga.beluga.repository.CertificationCouponRepository;
import com.beluga.beluga.repository.CourseKickRepository;
import com.beluga.beluga.repository.CourseRejoinRequestRepository;
import com.beluga.beluga.repository.CourseRepository;
import com.beluga.beluga.repository.EnrollmentRepository;
import com.beluga.beluga.repository.StudentCertificateRepository;
import com.beluga.beluga.repository.StudentProjectRepository;
import com.beluga.beluga.repository.StudentRepository;
import com.beluga.beluga.repository.StudentResumeRepository;
import com.beluga.beluga.security.CurrentUserService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Instant;
import java.time.Year;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class StudentService {

    private final CurrentUserService currentUserService;
    private final StudentRepository studentRepository;
    private final CourseRepository courseRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final CourseKickRepository courseKickRepository;
    private final CourseRejoinRequestRepository rejoinRequestRepository;
    private final CertificationCouponRepository couponRepository;
    private final StudentCertificateRepository certificateRepository;
    private final StudentProjectRepository projectRepository;
    private final StudentResumeRepository resumeRepository;
    private final CareerRoleRepository careerRoleRepository;
    private final SkillService skillService;
    private final DtoMapper mapper;

    private final SecureRandom secureRandom = new SecureRandom();

    @Transactional(readOnly = true)
    public StudentDtos.StudentProfileDto getMyProfile() {
        return mapper.toStudentProfileDto(currentUserService.requireStudent());
    }

    @Transactional
    public StudentDtos.StudentProfileDto updateMyProfile(StudentDtos.UpdateStudentProfileRequest req) {
        Student student = currentUserService.requireStudent();
        if (req.name() != null && !req.name().isBlank()) {
            student.setFullName(req.name().trim());
        }
        if (req.dateOfBirth() != null) {
            student.setDateOfBirth(req.dateOfBirth());
        }
        if (req.lastQualification() != null && !req.lastQualification().isBlank()) {
            student.setLastQualification(QualificationLevel.fromValue(req.lastQualification()));
        }
        if (req.primaryPhone() != null && !req.primaryPhone().isBlank()) {
            student.setPrimaryPhone(req.primaryPhone().trim());
        }
        if (req.secondaryPhone() != null) {
            student.setSecondaryPhone(req.secondaryPhone().isBlank() ? null : req.secondaryPhone().trim());
        }
        if (req.employmentStatus() != null && !req.employmentStatus().isBlank()) {
            String empStatus = req.employmentStatus().trim().toUpperCase();
            if ("EMPLOYED".equals(empStatus) && hasFutureGraduationYear(student)) {
                throw ApiException.badRequest(
                        "Students with a future graduation year cannot be marked as EMPLOYED."
                );
            }
            student.setEmploymentStatus(empStatus);
            if (!"EMPLOYED".equals(empStatus)) {
                student.setEmployer(null);
                student.setCurrentJobRole(null);
            }
        }
        if ("EMPLOYED".equals(student.getEmploymentStatus())) {
            if (req.employer() != null) {
                student.setEmployer(req.employer().isBlank() ? null : req.employer().trim());
            }
            if (req.currentRole() != null) {
                student.setCurrentJobRole(req.currentRole().isBlank() ? null : req.currentRole().trim());
            }
        }
        if (req.presentAddress() != null) {
            student.setPresentAddress(mapper.toAddress(req.presentAddress()));
        }
        if (req.sameAsPresentAddress() != null) {
            student.setSameAsPresentAddress(req.sameAsPresentAddress());
        }
        if (student.isSameAsPresentAddress()) {
            student.setPermanentAddress(student.getPresentAddress());
        } else if (req.permanentAddress() != null) {
            student.setPermanentAddress(mapper.toAddress(req.permanentAddress()));
        }
        return mapper.toStudentProfileDto(studentRepository.save(student));
    }

    @Transactional(readOnly = true)
    public List<StudentDtos.StudentEnrollmentDto> listMyEnrollments(EnrollmentStatus status) {
        Student student = currentUserService.requireStudent();
        List<Enrollment> enrollments = status == null
                ? enrollmentRepository.findByStudentUserId(student.getUserId())
                : enrollmentRepository.findByStudentUserIdAndStatus(student.getUserId(), status);
        return enrollments.stream().map(mapper::toEnrollmentDto).toList();
    }

    @Transactional
    public StudentDtos.StudentEnrollmentDto enrollInCourse(Long courseId) {
        Student student = currentUserService.requireStudent();
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> ApiException.notFound("Course not found."));
        if (course.getStatus() != CourseStatus.AVAILABLE) {
            throw ApiException.conflict("Course is not available for enrollment.");
        }
        if (enrollmentRepository.findByStudentUserIdAndCourseId(student.getUserId(), courseId).isPresent()) {
            throw ApiException.conflict("You are already enrolled in this course.");
        }
        Enrollment saved = enrollmentRepository.save(Enrollment.builder()
                .student(student)
                .course(course)
                .status(EnrollmentStatus.IN_PROGRESS)
                .progressPercent(0)
                .build());
        return mapper.toEnrollmentDto(saved);
    }

    @Transactional
    public StudentDtos.StudentEnrollmentDto updateProgress(Long enrollmentId, StudentDtos.ProgressUpdateRequest req) {
        Student student = currentUserService.requireStudent();
        Enrollment enrollment = enrollmentRepository.findByIdAndStudentUserId(enrollmentId, student.getUserId())
                .orElseThrow(() -> ApiException.notFound("Enrollment not found."));
        if (enrollment.getStatus() == EnrollmentStatus.KICKED) {
            throw ApiException.forbidden("ENROLLMENT_KICKED", "Cannot update progress on a kicked enrollment.");
        }
        if (req.lastWatchedVideoId() != null) {
            CourseVideo video = enrollment.getCourse().getVideos().stream()
                    .filter(v -> v.getId().equals(req.lastWatchedVideoId()))
                    .findFirst()
                    .orElseThrow(() -> ApiException.badRequest("Video does not belong to this course."));
            enrollment.setLastWatchedVideo(video);
        }
        enrollment.setProgressPercent(req.progressPercent());
        if (req.progressPercent() == 100 && enrollment.getStatus() != EnrollmentStatus.COMPLETED) {
            enrollment.setStatus(EnrollmentStatus.COMPLETED);
            enrollment.setCompletedAt(Instant.now());
            enrollment.setRevising(false);
            student.getSkills().addAll(enrollment.getCourse().getSkills());
            studentRepository.save(student);
            if (certificateRepository.findByStudentUserIdAndCourseId(student.getUserId(), enrollment.getCourse().getId()).isEmpty()) {
                certificateRepository.save(StudentCertificate.builder()
                        .student(student)
                        .course(enrollment.getCourse())
                        .title(enrollment.getCourse().getName() + " Completion Certificate")
                        .certificateKey(enrollment.getCourse().getCertificateTemplateKey() != null
                                ? enrollment.getCourse().getCertificateTemplateKey()
                                : "/certificates/course-" + enrollment.getCourse().getId() + "-student-" + student.getUserId() + ".pdf")
                        .external(false)
                        .issuedAt(Instant.now())
                        .build());
            }
        }
        return mapper.toEnrollmentDto(enrollmentRepository.save(enrollment));
    }

    @Transactional
    public StudentDtos.StudentEnrollmentDto reviseEnrollment(Long enrollmentId) {
        Student student = currentUserService.requireStudent();
        Enrollment enrollment = enrollmentRepository.findByIdAndStudentUserId(enrollmentId, student.getUserId())
                .orElseThrow(() -> ApiException.notFound("Enrollment not found."));
        if (enrollment.getStatus() != EnrollmentStatus.COMPLETED) {
            throw ApiException.badRequest("Only completed courses can be revised.");
        }
        enrollment.setRevising(true);
        enrollment.setProgressPercent(0);
        return mapper.toEnrollmentDto(enrollmentRepository.save(enrollment));
    }

    @Transactional
    public StudentDtos.StudentEnrollmentDto requestRejoin(Long enrollmentId, StudentDtos.RejoinRequestPayload payload) {
        Student student = currentUserService.requireStudent();
        Enrollment enrollment = enrollmentRepository.findByIdAndStudentUserId(enrollmentId, student.getUserId())
                .orElseThrow(() -> ApiException.notFound("Enrollment not found."));
        if (enrollment.getStatus() != EnrollmentStatus.KICKED) {
            throw ApiException.badRequest("Only kicked enrollments can request a rejoin.");
        }
        if (rejoinRequestRepository.existsByEnrollmentIdAndStatus(enrollmentId, RejoinRequestStatus.PENDING)) {
            throw ApiException.conflict("A pending rejoin request already exists for this enrollment.");
        }
        CourseKick latestKick = courseKickRepository.findTopByEnrollmentIdOrderByKickedAtDesc(enrollmentId)
                .orElseThrow(() -> ApiException.notFound("Course kick record not found."));
        rejoinRequestRepository.save(CourseRejoinRequest.builder()
                .enrollment(enrollment)
                .courseKick(latestKick)
                .studentMessage(payload != null ? payload.message() : null)
                .status(RejoinRequestStatus.PENDING)
                .build());
        return mapper.toEnrollmentDto(enrollment);
    }

    @Transactional(readOnly = true)
    public List<StudentDtos.AlternativeCourseOfferDto> listAlternativeCourses(Long enrollmentId) {
        Student student = currentUserService.requireStudent();
        Enrollment enrollment = enrollmentRepository.findByIdAndStudentUserId(enrollmentId, student.getUserId())
                .orElseThrow(() -> ApiException.notFound("Enrollment not found."));
        if (enrollment.getCourse().getStatus() != CourseStatus.SUSPENDED_UNTRUSTED_PROVIDER) {
            throw ApiException.badRequest("This enrollment is not eligible for an untrusted-provider remedy.");
        }
        Set<String> sourceSkills = enrollment.getCourse().getSkills().stream()
                .map(Skill::getName)
                .collect(Collectors.toSet());
        return courseRepository.searchCourses(CourseStatus.AVAILABLE, null, null, null, PageRequest.of(0, 20))
                .getContent().stream()
                .filter(c -> !c.getId().equals(enrollment.getCourse().getId()))
                .map(c -> {
                    List<String> matched = c.getSkills().stream()
                            .map(Skill::getName)
                            .filter(sourceSkills::contains)
                            .toList();
                    return new StudentDtos.AlternativeCourseOfferDto(
                            String.valueOf(c.getId()),
                            c.getName(),
                            c.getProvider().getName(),
                            matched.isEmpty() ? c.getSkills().stream().map(Skill::getName).toList() : matched,
                            c.getDurationDays()
                    );
                })
                .toList();
    }

    @Transactional
    public StudentDtos.StudentCouponDto claimAlternative(Long enrollmentId, Long replacementCourseId) {
        Student student = currentUserService.requireStudent();
        Enrollment sourceEnrollment = enrollmentRepository.findByIdAndStudentUserId(enrollmentId, student.getUserId())
                .orElseThrow(() -> ApiException.notFound("Enrollment not found."));
        if (sourceEnrollment.getCourse().getStatus() != CourseStatus.SUSPENDED_UNTRUSTED_PROVIDER) {
            throw ApiException.badRequest("Remedy is only available for courses from kicked providers.");
        }
        if (couponRepository.existsBySourceEnrollmentId(sourceEnrollment.getId())) {
            throw ApiException.conflict("Free replacement and 95% coupon have already been claimed for this enrollment.");
        }
        Course replacementCourse = courseRepository.findById(replacementCourseId)
                .orElseThrow(() -> ApiException.notFound("Replacement course not found."));
        if (replacementCourse.getStatus() != CourseStatus.AVAILABLE) {
            throw ApiException.badRequest("Replacement course must be AVAILABLE.");
        }

        Enrollment replacementEnrollment = enrollmentRepository
                .findByStudentUserIdAndCourseId(student.getUserId(), replacementCourse.getId())
                .orElseGet(() -> enrollmentRepository.save(Enrollment.builder()
                        .student(student)
                        .course(replacementCourse)
                        .status(EnrollmentStatus.IN_PROGRESS)
                        .progressPercent(0)
                        .freeReplacement(true)
                        .build()));

        byte[] randomBytes = new byte[6];
        secureRandom.nextBytes(randomBytes);
        String code = "BELUGA95-" + HexFormat.of().formatHex(randomBytes).toUpperCase();

        CertificationCoupon coupon = couponRepository.save(CertificationCoupon.builder()
                .student(student)
                .sourceEnrollment(sourceEnrollment)
                .replacementEnrollment(replacementEnrollment)
                .code(code)
                .discountPercent((short) 95)
                .build());
        return mapper.toCouponDto(coupon);
    }

    @Transactional(readOnly = true)
    public List<StudentDtos.StudentCouponDto> listMyCoupons() {
        Student student = currentUserService.requireStudent();
        return couponRepository.findByStudentUserId(student.getUserId()).stream()
                .map(mapper::toCouponDto)
                .toList();
    }

    @Transactional
    public StudentDtos.StudentCouponDto redeemCoupon(StudentDtos.RedeemCouponRequest req) {
        Student student = currentUserService.requireStudent();
        CertificationCoupon coupon = couponRepository.findByCodeIgnoreCaseAndStudentUserId(req.code().trim(), student.getUserId())
                .orElseThrow(() -> ApiException.notFound("Coupon not found."));
        if (coupon.getUsedAt() != null) {
            throw ApiException.conflict("Coupon has already been used.");
        }
        if (coupon.getExpiresAt() != null && coupon.getExpiresAt().isBefore(Instant.now())) {
            throw ApiException.badRequest("Coupon has expired.");
        }
        Course course = courseRepository.findById(req.courseId())
                .orElseThrow(() -> ApiException.notFound("Course not found."));
        coupon.setUsedAt(Instant.now());
        coupon.setRedeemedCourse(course);
        return mapper.toCouponDto(couponRepository.save(coupon));
    }

    @Transactional(readOnly = true)
    public List<CommonDtos.CareerRoleDto> listTargetRoles() {
        Student student = currentUserService.requireStudent();
        return student.getTargetRoles().stream().map(mapper::toCareerRoleDto).toList();
    }

    @Transactional
    public List<CommonDtos.CareerRoleDto> addTargetRole(Long roleId) {
        Student student = currentUserService.requireStudent();
        CareerRole role = careerRoleRepository.findById(roleId)
                .orElseThrow(() -> ApiException.notFound("Career role not found."));
        student.getTargetRoles().add(role);
        studentRepository.save(student);
        return student.getTargetRoles().stream().map(mapper::toCareerRoleDto).toList();
    }

    @Transactional
    public void removeTargetRole(Long roleId) {
        Student student = currentUserService.requireStudent();
        student.getTargetRoles().removeIf(r -> r.getId().equals(roleId));
        studentRepository.save(student);
    }

    @Transactional(readOnly = true)
    public StudentDtos.SkillSummaryDto getSkillSummary() {
        Student student = currentUserService.requireStudent();
        Set<String> acquired = student.getSkills().stream().map(Skill::getName).collect(Collectors.toSet());
        Map<String, Integer> roleCounts = new LinkedHashMap<>();
        for (CareerRole role : student.getTargetRoles()) {
            int matched = (int) role.getSkills().stream().filter(s -> acquired.contains(s.getName())).count();
            roleCounts.put(role.getTitle(), matched);
        }
        return new StudentDtos.SkillSummaryDto(acquired.size() * 10, acquired.stream().sorted().toList(), roleCounts);
    }

    @Transactional(readOnly = true)
    public List<ProviderDtos.CourseDto> recommendCourses() {
        Student student = currentUserService.requireStudent();
        Set<String> acquired = student.getSkills().stream().map(Skill::getName).collect(Collectors.toSet());
        Set<String> missingRoleSkills = student.getTargetRoles().stream()
                .flatMap(r -> r.getSkills().stream())
                .map(Skill::getName)
                .filter(name -> !acquired.contains(name))
                .collect(Collectors.toSet());

        return courseRepository.searchCourses(CourseStatus.AVAILABLE, null, null, null, PageRequest.of(0, 20))
                .getContent().stream()
                .filter(c -> missingRoleSkills.isEmpty() || c.getSkills().stream().anyMatch(s -> missingRoleSkills.contains(s.getName())))
                .limit(6)
                .map(mapper::toCourseDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<StudentDtos.StudentCertificateDto> listMyCertificates() {
        Student student = currentUserService.requireStudent();
        return certificateRepository.findByStudentUserIdOrderByIssuedAtDesc(student.getUserId()).stream()
                .map(mapper::toCertificateDto)
                .toList();
    }

    @Transactional
    public StudentDtos.StudentCertificateDto addExternalCertificate(StudentDtos.CreateExternalCertificateRequest req) {
        Student student = currentUserService.requireStudent();
        StudentCertificate saved = certificateRepository.save(StudentCertificate.builder()
                .student(student)
                .title(req.title().trim())
                .issuerName(req.issuer().trim())
                .certificateKey(req.credentialUrl().trim())
                .external(true)
                .issuedAt(Instant.now())
                .build());
        return mapper.toCertificateDto(saved);
    }

    @Transactional(readOnly = true)
    public List<StudentDtos.StudentProjectDto> listMyProjects() {
        Student student = currentUserService.requireStudent();
        return projectRepository.findByStudentUserIdOrderByCreatedAtDesc(student.getUserId()).stream()
                .map(this::toProjectDto)
                .toList();
    }

    @Transactional
    public StudentDtos.StudentProjectDto addProject(StudentDtos.CreateProjectRequest req) {
        Student student = currentUserService.requireStudent();
        StudentProject saved = projectRepository.save(StudentProject.builder()
                .student(student)
                .title(req.title().trim())
                .description(req.description())
                .projectUrl(req.projectUrl())
                .repoUrl(req.repoUrl())
                .skills(skillService.resolveSkills(req.skills()))
                .build());
        return toProjectDto(saved);
    }

    @Transactional(readOnly = true)
    public List<StudentDtos.StudentResumeDto> listMyResumes() {
        Student student = currentUserService.requireStudent();
        return resumeRepository.findByStudentUserIdOrderByUploadedAtDesc(student.getUserId()).stream()
                .map(this::toResumeDto)
                .toList();
    }

    @Transactional
    public StudentDtos.StudentResumeDto addResume(StudentDtos.CreateResumeRequest req) {
        Student student = currentUserService.requireStudent();
        if (req.isPrimary()) {
            List<StudentResume> existing = resumeRepository.findByStudentUserIdOrderByUploadedAtDesc(student.getUserId());
            existing.forEach(r -> r.setPrimaryResume(false));
            resumeRepository.saveAll(existing);
        }
        StudentResume saved = resumeRepository.save(StudentResume.builder()
                .student(student)
                .label(req.label().trim())
                .fileName(req.fileName().trim())
                .targetRole(req.targetRole())
                .fileKey("/uploads/resumes/" + student.getUserId() + "/" + req.fileName().trim())
                .primaryResume(req.isPrimary())
                .build());
        return toResumeDto(saved);
    }

    private boolean hasFutureGraduationYear(Student student) {
        int currentYear = Year.now().getValue();
        return student.getEducations().stream().anyMatch(edu -> {
            try {
                return Integer.parseInt(edu.getEndYear().trim()) > currentYear;
            } catch (Exception e) {
                return false;
            }
        });
    }

    private StudentDtos.StudentProjectDto toProjectDto(StudentProject p) {
        return new StudentDtos.StudentProjectDto(
                String.valueOf(p.getId()),
                p.getTitle(),
                p.getDescription(),
                p.getProjectUrl(),
                p.getRepoUrl(),
                p.getSkills().stream().map(Skill::getName).toList()
        );
    }

    private StudentDtos.StudentResumeDto toResumeDto(StudentResume r) {
        return new StudentDtos.StudentResumeDto(
                String.valueOf(r.getId()),
                r.getLabel(),
                r.getFileName(),
                r.getTargetRole(),
                r.getUploadedAt(),
                r.isPrimaryResume()
        );
    }
}
