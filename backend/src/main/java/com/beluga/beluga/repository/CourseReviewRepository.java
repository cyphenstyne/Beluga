package com.beluga.beluga.repository;

import com.beluga.beluga.domain.entity.CourseReview;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface CourseReviewRepository extends JpaRepository<CourseReview, Long> {
    List<CourseReview> findByCourseId(Long courseId);
    Optional<CourseReview> findByStudentUserIdAndCourseId(Long studentId, Long courseId);

    @Query("SELECT COALESCE(AVG(r.rating), 0) FROM CourseReview r WHERE r.course.id = :courseId")
    double averageRatingForCourse(@Param("courseId") Long courseId);

    @Query("SELECT COALESCE(AVG(r.rating), 0) FROM CourseReview r WHERE r.course.provider.userId = :providerId")
    double averageRatingForProvider(@Param("providerId") Long providerId);

    @Query("SELECT r.course.id, AVG(r.rating) FROM CourseReview r WHERE r.course.id IN :courseIds GROUP BY r.course.id")
    List<Object[]> averageRatingsByCourseIds(@Param("courseIds") List<Long> courseIds);
}
