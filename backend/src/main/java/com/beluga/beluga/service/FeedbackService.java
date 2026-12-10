package com.beluga.beluga.service;

import com.beluga.beluga.domain.entity.Course;
import com.beluga.beluga.domain.entity.CourseReview;
import com.beluga.beluga.domain.entity.PlatformFeedback;
import com.beluga.beluga.domain.entity.Student;
import com.beluga.beluga.domain.entity.User;
import com.beluga.beluga.domain.enums.FeedbackTargetType;
import com.beluga.beluga.domain.enums.FeedbackType;
import com.beluga.beluga.dto.FeedbackDtos;
import com.beluga.beluga.exception.ApiException;
import com.beluga.beluga.repository.CourseRepository;
import com.beluga.beluga.repository.CourseReviewRepository;
import com.beluga.beluga.repository.EnrollmentRepository;
import com.beluga.beluga.repository.PlatformFeedbackRepository;
import com.beluga.beluga.security.CurrentUserService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class FeedbackService {

    private final PlatformFeedbackRepository feedbackRepository;
    private final CourseReviewRepository reviewRepository;
    private final CourseRepository courseRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final CurrentUserService currentUserService;
    private final DtoMapper mapper;

    @Transactional(readOnly = true)
    public List<FeedbackDtos.FeedbackDto> listFeedback() {
        User user = currentUserService.requireAuthenticatedUser();
        List<PlatformFeedback> entries = switch (user.getRole()) {
            case ADMIN -> feedbackRepository.findAllByOrderByCreatedAtDesc();
            case STUDENT, COURSE_PROVIDER -> feedbackRepository.findByUserIdOrderByCreatedAtDesc(user.getId());
        };
        return entries.stream().map(mapper::toFeedbackDto).toList();
    }

    @Transactional
    public FeedbackDtos.FeedbackDto submitFeedback(FeedbackDtos.CreateFeedbackRequest req) {
        User user = currentUserService.requireAuthenticatedUser();
        FeedbackTargetType targetType = req.targetType() != null ? req.targetType() : FeedbackTargetType.GENERAL;
        if (req.feedbackType() == FeedbackType.REPORT && targetType == FeedbackTargetType.GENERAL) {
            throw ApiException.badRequest("Reports must specify a targetType other than GENERAL.");
        }
        if (targetType != FeedbackTargetType.GENERAL && req.targetId() == null) {
            throw ApiException.badRequest("targetId is required when targetType is not GENERAL.");
        }

        PlatformFeedback saved = feedbackRepository.save(PlatformFeedback.builder()
                .user(user)
                .feedbackType(req.feedbackType())
                .targetType(targetType)
                .targetId(targetType == FeedbackTargetType.GENERAL ? null : req.targetId())
                .content(req.content().trim())
                .build());
        return mapper.toFeedbackDto(saved);
    }

    @Transactional(readOnly = true)
    public List<FeedbackDtos.CourseReviewDto> listCourseReviews(Long courseId) {
        return reviewRepository.findByCourseId(courseId).stream()
                .map(mapper::toCourseReviewDto)
                .toList();
    }

    @Transactional
    public FeedbackDtos.CourseReviewDto submitCourseReview(Long courseId, FeedbackDtos.CreateCourseReviewRequest req) {
        Student student = currentUserService.requireStudent();
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> ApiException.notFound("Course not found."));
        enrollmentRepository.findByStudentUserIdAndCourseId(student.getUserId(), courseId)
                .orElseThrow(() -> ApiException.forbidden("NOT_ENROLLED", "You must be enrolled in this course to review it."));

        CourseReview review = reviewRepository.findByStudentUserIdAndCourseId(student.getUserId(), courseId)
                .orElseGet(() -> CourseReview.builder().student(student).course(course).build());
        review.setRating(req.rating());
        review.setComment(req.comment() != null ? req.comment().trim() : null);
        return mapper.toCourseReviewDto(reviewRepository.save(review));
    }
}
