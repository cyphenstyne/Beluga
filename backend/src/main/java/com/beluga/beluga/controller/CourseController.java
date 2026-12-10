package com.beluga.beluga.controller;

import com.beluga.beluga.dto.ProviderDtos;
import com.beluga.beluga.dto.StudentDtos;
import com.beluga.beluga.service.EnrollmentService;
import com.beluga.beluga.service.ProviderService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/courses")
@RequiredArgsConstructor
public class CourseController {

    private final EnrollmentService enrollmentService;
    private final ProviderService providerService;

    @PostMapping("/{courseId}/enrollments")
    public ResponseEntity<StudentDtos.StudentEnrollmentDto> enroll(@PathVariable Long courseId) {
        return ResponseEntity.status(HttpStatus.CREATED).body(enrollmentService.enrollInCourse(courseId));
    }

    @PostMapping
    public ResponseEntity<ProviderDtos.CourseDto> createCourse(
            @Valid @RequestBody ProviderDtos.CreateCourseRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(providerService.createCourse(request));
    }

    @PostMapping("/{courseId}/materials")
    public ResponseEntity<ProviderDtos.CourseDto> addMaterial(
            @PathVariable Long courseId,
            @Valid @RequestBody ProviderDtos.AddMaterialRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(providerService.addMaterial(courseId, request));
    }

    @PostMapping("/{courseId}/videos")
    public ResponseEntity<ProviderDtos.CourseDto> addVideo(
            @PathVariable Long courseId,
            @Valid @RequestBody ProviderDtos.AddVideoRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(providerService.addVideo(courseId, request));
    }

    @PatchMapping("/{courseId}/videos/reorder")
    public ResponseEntity<ProviderDtos.CourseDto> reorderVideos(
            @PathVariable Long courseId,
            @Valid @RequestBody ProviderDtos.ReorderVideosRequest request
    ) {
        return ResponseEntity.ok(providerService.reorderVideos(courseId, request));
    }

    @PostMapping("/{courseId}/discontinue")
    public ResponseEntity<ProviderDtos.CourseDto> discontinue(@PathVariable Long courseId) {
        return ResponseEntity.ok(providerService.discontinueCourse(courseId));
    }

    @GetMapping("/{courseId}/students")
    public ResponseEntity<List<ProviderDtos.EnlistedStudentDto>> listCourseStudents(@PathVariable Long courseId) {
        return ResponseEntity.ok(providerService.listCourseStudents(courseId));
    }

    @PostMapping("/{courseId}/students/{studentId}/kick")
    public ResponseEntity<ProviderDtos.EnlistedStudentDto> kickStudent(
            @PathVariable Long courseId,
            @PathVariable Long studentId,
            @Valid @RequestBody ProviderDtos.KickStudentRequest request
    ) {
        return ResponseEntity.ok(providerService.kickStudentFromCourse(courseId, studentId, request.reason()));
    }
}
