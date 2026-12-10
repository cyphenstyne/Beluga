package com.beluga.beluga.service;

import com.beluga.beluga.domain.entity.Course;
import com.beluga.beluga.domain.entity.CourseProvider;
import com.beluga.beluga.domain.enums.AccountStatus;
import com.beluga.beluga.domain.enums.ApprovalStatus;
import com.beluga.beluga.domain.enums.CourseStatus;
import com.beluga.beluga.domain.enums.UserRole;
import com.beluga.beluga.dto.AdminDtos;
import com.beluga.beluga.dto.CommonDtos;
import com.beluga.beluga.dto.ProviderDtos;
import com.beluga.beluga.exception.ApiException;
import com.beluga.beluga.repository.CareerRoleRepository;
import com.beluga.beluga.repository.CourseProviderRepository;
import com.beluga.beluga.repository.CourseRepository;
import com.beluga.beluga.repository.CourseReviewRepository;
import com.beluga.beluga.repository.EnrollmentRepository;
import com.beluga.beluga.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class CatalogQueryService {

    private final UserRepository userRepository;
    private final CourseRepository courseRepository;
    private final CourseProviderRepository providerRepository;
    private final CareerRoleRepository careerRoleRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final CourseReviewRepository reviewRepository;
    private final ReadModelLoader readModelLoader;
    private final DtoMapper mapper;

    @Transactional(readOnly = true)
    public Map<String, Long> highlights() {
        return Map.of(
                "activeStudents", userRepository.countByRoleAndStatus(UserRole.STUDENT, AccountStatus.ACTIVE),
                "approvedProviders", userRepository.countByRoleAndStatus(UserRole.COURSE_PROVIDER, AccountStatus.ACTIVE),
                "availableCourses", courseRepository.countByStatus(CourseStatus.AVAILABLE),
                "careerRoles", careerRoleRepository.count(),
                "totalEnrollments", enrollmentRepository.count()
        );
    }

    @Transactional(readOnly = true)
    public List<CommonDtos.CareerRoleDto> listRoles(
            BigDecimal minPayLpa,
            BigDecimal maxPayLpa,
            BigDecimal minExp,
            BigDecimal maxExp,
            String search
    ) {
        String cleanSearch = search != null && !search.isBlank() ? search.trim() : null;
        return careerRoleRepository.searchRoles(minPayLpa, maxPayLpa, minExp, maxExp, cleanSearch).stream()
                .map(mapper::toCareerRoleDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public CommonDtos.PaginatedResponse<ProviderDtos.CourseDto> listCourses(
            Long providerId,
            String search,
            String skill,
            CourseStatus status,
            int page,
            int size
    ) {
        int safePage = Math.max(0, page - 1);
        int safeSize = Math.min(Math.max(1, size), 100);
        Page<Course> coursePage = courseRepository.searchCourses(
                status,
                providerId,
                skill != null && !skill.isBlank() ? skill.trim() : null,
                search != null && !search.isBlank() ? search.trim() : null,
                PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "createdAt"))
        );
        List<ProviderDtos.CourseDto> mapped = readModelLoader.mapCourses(coursePage.getContent());
        return CommonDtos.PaginatedResponse.from(new PageImpl<>(mapped, coursePage.getPageable(), coursePage.getTotalElements()));
    }

    @Transactional(readOnly = true)
    public ProviderDtos.CourseDto getCourse(Long courseId) {
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> ApiException.notFound("Course not found."));
        return readModelLoader.mapCourse(course);
    }

    @Transactional(readOnly = true)
    public CommonDtos.PaginatedResponse<ProviderDtos.ProviderProfileDto> listProviders(
            String search,
            int page,
            int size
    ) {
        int safePage = Math.max(0, page - 1);
        int safeSize = Math.min(Math.max(1, size), 100);
        Page<ProviderDtos.ProviderProfileDto> result = providerRepository.searchProviders(
                ApprovalStatus.APPROVED,
                AccountStatus.ACTIVE,
                search != null && !search.isBlank() ? search.trim() : null,
                PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.ASC, "name"))
        ).map(mapper::toProviderProfileDto);
        return CommonDtos.PaginatedResponse.from(result);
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
        return readModelLoader.mapCourses(courses);
    }
}
