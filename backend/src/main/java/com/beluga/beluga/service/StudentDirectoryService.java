package com.beluga.beluga.service;

import com.beluga.beluga.domain.entity.Enrollment;
import com.beluga.beluga.domain.entity.Student;
import com.beluga.beluga.domain.entity.User;
import com.beluga.beluga.domain.enums.EnrollmentStatus;
import com.beluga.beluga.dto.AdminDtos;
import com.beluga.beluga.dto.CommonDtos;
import com.beluga.beluga.dto.StudentDtos;
import com.beluga.beluga.exception.ApiException;
import com.beluga.beluga.repository.EnrollmentRepository;
import com.beluga.beluga.repository.StudentRepository;
import com.beluga.beluga.security.CurrentUserService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class StudentDirectoryService {

    private final CurrentUserService currentUserService;
    private final StudentRepository studentRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final ReadModelLoader readModelLoader;
    private final DtoMapper mapper;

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
        return toAdminStudentDetail(student);
    }

    @Transactional(readOnly = true)
    public AdminDtos.AdminStudentDetailDto toAdminStudentDetail(Student student) {
        List<StudentDtos.StudentEnrollmentDto> enrollments = readModelLoader.mapEnrollments(
                enrollmentRepository.findByStudentUserId(student.getUserId())
        );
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
        List<Enrollment> enrollments = status == null
                ? enrollmentRepository.findByStudentUserId(studentId)
                : enrollmentRepository.findByStudentUserIdAndStatus(studentId, status);
        return readModelLoader.mapEnrollments(enrollments);
    }
}
