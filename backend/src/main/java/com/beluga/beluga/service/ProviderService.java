package com.beluga.beluga.service;

import com.beluga.beluga.domain.entity.Course;
import com.beluga.beluga.domain.entity.CourseKick;
import com.beluga.beluga.domain.entity.CourseMaterial;
import com.beluga.beluga.domain.entity.CourseProvider;
import com.beluga.beluga.domain.entity.CourseReview;
import com.beluga.beluga.domain.entity.CourseVideo;
import com.beluga.beluga.domain.entity.Enrollment;
import com.beluga.beluga.domain.entity.Trainer;
import com.beluga.beluga.domain.enums.CourseDifficulty;
import com.beluga.beluga.domain.enums.CourseStatus;
import com.beluga.beluga.domain.enums.EnrollmentStatus;
import com.beluga.beluga.dto.ProviderDtos;
import com.beluga.beluga.exception.ApiException;
import com.beluga.beluga.repository.CourseKickRepository;
import com.beluga.beluga.repository.CourseProviderRepository;
import com.beluga.beluga.repository.CourseRepository;
import com.beluga.beluga.repository.CourseReviewRepository;
import com.beluga.beluga.repository.EnrollmentRepository;
import com.beluga.beluga.repository.TrainerRepository;
import com.beluga.beluga.security.CurrentUserService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ProviderService {

    private final CurrentUserService currentUserService;
    private final CourseProviderRepository providerRepository;
    private final CourseRepository courseRepository;
    private final TrainerRepository trainerRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final CourseReviewRepository reviewRepository;
    private final CourseKickRepository courseKickRepository;
    private final SkillService skillService;
    private final DtoMapper mapper;
    private final ReadModelLoader readModelLoader;

    @Transactional(readOnly = true)
    public ProviderDtos.ProviderProfileDto getMyProfile() {
        return mapper.toProviderProfileDto(currentUserService.requireApprovedProvider());
    }

    @Transactional
    public ProviderDtos.ProviderProfileDto updateMyProfile(ProviderDtos.UpdateProviderProfileRequest req) {
        CourseProvider provider = currentUserService.requireApprovedProvider();
        if (req.name() != null && !req.name().isBlank()) {
            provider.setName(req.name().trim());
        }
        if (req.ownerName() != null && !req.ownerName().isBlank()) {
            provider.setOwnerName(req.ownerName().trim());
        }
        if (req.providerType() != null) {
            provider.setProviderType(req.providerType());
        }
        if (req.primaryPhone() != null && !req.primaryPhone().isBlank()) {
            provider.setPrimaryPhone(req.primaryPhone().trim());
        }
        if (req.secondaryPhone() != null) {
            provider.setSecondaryPhone(req.secondaryPhone().isBlank() ? null : req.secondaryPhone().trim());
        }
        if (req.websiteUrl() != null) {
            String trimmed = req.websiteUrl().trim();
            if (!trimmed.isEmpty() && !trimmed.startsWith("http://") && !trimmed.startsWith("https://")) {
                throw ApiException.badRequest("websiteUrl must use http:// or https://");
            }
            provider.setWebsiteUrl(trimmed.isEmpty() ? null : trimmed);
        }
        if (req.address() != null) {
            provider.setAddress(mapper.toAddress(req.address()));
        }
        return mapper.toProviderProfileDto(providerRepository.save(provider));
    }

    @Transactional(readOnly = true)
    public List<ProviderDtos.CourseDto> listMyCourses() {
        CourseProvider provider = currentUserService.requireApprovedProvider();
        return readModelLoader.mapCourses(courseRepository.findByProviderUserId(provider.getUserId()));
    }

    @Transactional
    public ProviderDtos.CourseDto createCourse(ProviderDtos.CreateCourseRequest req) {
        CourseProvider provider = currentUserService.requireApprovedProvider();
        Set<Trainer> trainers = new LinkedHashSet<>();
        if (req.trainerIds() != null) {
            for (Long trainerId : req.trainerIds()) {
                Trainer trainer = trainerRepository.findByIdAndProviderUserId(trainerId, provider.getUserId())
                        .orElseThrow(() -> ApiException.forbidden("FORBIDDEN_TRAINER", "Trainer does not belong to your organization."));
                trainers.add(trainer);
            }
        }
        Course course = courseRepository.save(Course.builder()
                .provider(provider)
                .name(req.name().trim())
                .description(req.description().trim())
                .level(CourseDifficulty.fromValue(req.level()))
                .durationDays(req.durationDays())
                .status(CourseStatus.AVAILABLE)
                .skills(skillService.resolveSkills(req.skills()))
                .trainers(trainers)
                .build());
        return readModelLoader.mapCourse(course);
    }

    @Transactional
    public ProviderDtos.CourseDto addMaterial(Long courseId, ProviderDtos.AddMaterialRequest req) {
        Course course = requireOwnedCourse(courseId);
        course.getMaterials().add(CourseMaterial.builder()
                .course(course)
                .title(req.title().trim())
                .fileName(req.fileName().trim())
                .fileKey(req.fileUrl().trim())
                .sizeBytes(req.sizeBytes())
                .build());
        return readModelLoader.mapCourse(courseRepository.save(course));
    }

    @Transactional
    public ProviderDtos.CourseDto addVideo(Long courseId, ProviderDtos.AddVideoRequest req) {
        Course course = requireOwnedCourse(courseId);
        int nextOrder = course.getVideos().stream()
                .mapToInt(CourseVideo::getSequenceOrder)
                .max()
                .orElse(0) + 1;
        course.getVideos().add(CourseVideo.builder()
                .course(course)
                .title(req.title().trim())
                .fileName(req.fileName().trim())
                .fileKey(req.videoUrl().trim())
                .sequenceOrder(nextOrder)
                .fileSizeBytes(req.sizeBytes())
                .durationLabel(req.durationLabel())
                .build());
        return readModelLoader.mapCourse(courseRepository.save(course));
    }

    @Transactional
    public ProviderDtos.CourseDto reorderVideos(Long courseId, ProviderDtos.ReorderVideosRequest req) {
        Course course = requireOwnedCourse(courseId);
        Map<Long, CourseVideo> byId = course.getVideos().stream()
                .collect(Collectors.toMap(CourseVideo::getId, Function.identity()));
        if (req.orderedVideoIds().size() != byId.size() || !byId.keySet().containsAll(req.orderedVideoIds())) {
            throw ApiException.badRequest("orderedVideoIds must include all videos of the course.");
        }
        int order = 1;
        for (Long videoId : req.orderedVideoIds()) {
            byId.get(videoId).setSequenceOrder(order++);
        }
        return readModelLoader.mapCourse(courseRepository.save(course));
    }

    @Transactional
    public ProviderDtos.CourseDto discontinueCourse(Long courseId) {
        Course course = requireOwnedCourse(courseId);
        course.setStatus(CourseStatus.DISCONTINUED);
        return readModelLoader.mapCourse(courseRepository.save(course));
    }

    @Transactional(readOnly = true)
    public List<ProviderDtos.EnlistedStudentDto> listCourseStudents(Long courseId) {
        Course course = requireOwnedCourse(courseId);
        return enrollmentRepository.findByCourseId(course.getId()).stream()
                .map(e -> {
                    Optional<CourseReview> review = reviewRepository.findByStudentUserIdAndCourseId(
                            e.getStudent().getUserId(), course.getId()
                    );
                    Optional<CourseKick> kick = e.getStatus() == EnrollmentStatus.KICKED
                            ? courseKickRepository.findTopByEnrollmentIdOrderByKickedAtDesc(e.getId())
                            : Optional.empty();
                    return new ProviderDtos.EnlistedStudentDto(
                            String.valueOf(e.getId()),
                            mapper.toStudentProfileDto(e.getStudent()),
                            e.getEnrolledAt(),
                            e.getProgressPercent(),
                            review.map(r -> (int) r.getRating()).orElse(null),
                            review.map(CourseReview::getComment).orElse(""),
                            e.getStatus() == EnrollmentStatus.KICKED ? "KICKED" : "ENLISTED",
                            kick.map(CourseKick::getReason).orElse(null),
                            kick.map(CourseKick::getKickedAt).orElse(null)
                    );
                })
                .toList();
    }

    @Transactional
    public ProviderDtos.EnlistedStudentDto kickStudentFromCourse(Long courseId, Long studentId, String reason) {
        Course course = requireOwnedCourse(courseId);
        if (reason == null || reason.isBlank()) {
            throw ApiException.badRequest("Kick reason is required.");
        }
        Enrollment enrollment = enrollmentRepository.findByStudentUserIdAndCourseId(studentId, course.getId())
                .orElseThrow(() -> ApiException.notFound("Student is not enrolled in this course."));
        enrollment.setStatus(EnrollmentStatus.KICKED);
        enrollment.setCompletedAt(null);
        enrollment.setRevising(false);
        enrollmentRepository.save(enrollment);

        CourseKick kick = courseKickRepository.save(CourseKick.builder()
                .enrollment(enrollment)
                .courseId(course.getId())
                .kickedByProviderId(course.getProvider().getUserId())
                .reason(reason.trim())
                .build());

        return new ProviderDtos.EnlistedStudentDto(
                String.valueOf(enrollment.getId()),
                mapper.toStudentProfileDto(enrollment.getStudent()),
                enrollment.getEnrolledAt(),
                enrollment.getProgressPercent(),
                null,
                "",
                "KICKED",
                kick.getReason(),
                kick.getKickedAt()
        );
    }

    @Transactional(readOnly = true)
    public List<ProviderDtos.TrainerDto> listMyTrainers() {
        CourseProvider provider = currentUserService.requireApprovedProvider();
        double providerRating = reviewRepository.averageRatingForProvider(provider.getUserId());
        List<Course> providerCourses = courseRepository.findByProviderUserId(provider.getUserId());
        return trainerRepository.findByProviderUserId(provider.getUserId()).stream()
                .map(t -> toTrainerWithCourses(t, providerCourses, providerRating))
                .toList();
    }

    @Transactional(readOnly = true)
    public ProviderDtos.TrainerDto getMyTrainer(Long trainerId) {
        CourseProvider provider = currentUserService.requireApprovedProvider();
        Trainer trainer = trainerRepository.findByIdAndProviderUserId(trainerId, provider.getUserId())
                .orElseThrow(() -> ApiException.notFound("Trainer not found."));
        double providerRating = reviewRepository.averageRatingForProvider(provider.getUserId());
        List<Course> providerCourses = courseRepository.findByProviderUserId(provider.getUserId());
        return toTrainerWithCourses(trainer, providerCourses, providerRating);
    }

    @Transactional
    public ProviderDtos.TrainerDto createTrainer(ProviderDtos.CreateTrainerRequest req) {
        CourseProvider provider = currentUserService.requireApprovedProvider();
        Trainer saved = trainerRepository.save(Trainer.builder()
                .provider(provider)
                .fullName(req.name().trim())
                .qualifications(req.qualifications().trim())
                .primaryPhone(req.primaryPhone().trim())
                .secondaryPhone(req.secondaryPhone() != null && !req.secondaryPhone().isBlank() ? req.secondaryPhone().trim() : null)
                .address(mapper.toAddress(req.address()))
                .build());
        return mapper.toTrainerDto(saved, List.of(), 0.0);
    }

    private Course requireOwnedCourse(Long courseId) {
        CourseProvider provider = currentUserService.requireApprovedProvider();
        return courseRepository.findByIdAndProviderUserId(courseId, provider.getUserId())
                .orElseThrow(() -> ApiException.forbidden("FORBIDDEN_COURSE", "You do not own this course."));
    }

    private ProviderDtos.TrainerDto toTrainerWithCourses(Trainer t, List<Course> providerCourses, double avgRating) {
        List<String> courseIds = providerCourses.stream()
                .filter(c -> c.getTrainers().stream().anyMatch(tr -> tr.getId().equals(t.getId())))
                .map(c -> String.valueOf(c.getId()))
                .toList();
        return mapper.toTrainerDto(t, courseIds, avgRating);
    }
}
