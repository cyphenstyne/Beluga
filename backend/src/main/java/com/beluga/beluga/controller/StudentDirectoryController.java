package com.beluga.beluga.controller;

import com.beluga.beluga.domain.enums.EnrollmentStatus;
import com.beluga.beluga.dto.AdminDtos;
import com.beluga.beluga.dto.CommonDtos;
import com.beluga.beluga.dto.StudentDtos;
import com.beluga.beluga.service.StudentDirectoryService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/students")
@RequiredArgsConstructor
public class StudentDirectoryController {

    private final StudentDirectoryService studentDirectoryService;

    @GetMapping
    public ResponseEntity<CommonDtos.PaginatedResponse<StudentDtos.StudentProfileDto>> listStudents(
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return ResponseEntity.ok(studentDirectoryService.listStudents(search, page, size));
    }

    @GetMapping("/{studentId}")
    public ResponseEntity<AdminDtos.AdminStudentDetailDto> getStudentDetail(@PathVariable Long studentId) {
        return ResponseEntity.ok(studentDirectoryService.getStudentDetail(studentId));
    }

    @GetMapping("/{studentId}/enrollments")
    public ResponseEntity<List<StudentDtos.StudentEnrollmentDto>> getStudentEnrollments(
            @PathVariable Long studentId,
            @RequestParam(required = false) EnrollmentStatus status
    ) {
        return ResponseEntity.ok(studentDirectoryService.getStudentEnrollments(studentId, status));
    }
}
