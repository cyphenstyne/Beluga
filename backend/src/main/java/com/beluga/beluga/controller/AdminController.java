package com.beluga.beluga.controller;

import com.beluga.beluga.domain.enums.EnrollmentStatus;
import com.beluga.beluga.dto.AdminDtos;
import com.beluga.beluga.dto.CommonDtos;
import com.beluga.beluga.dto.ProviderDtos;
import com.beluga.beluga.dto.StudentDtos;
import com.beluga.beluga.service.AdminService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
public class AdminController {

    private final AdminService adminService;

    @GetMapping("/admin/providers")
    public ResponseEntity<?> listAdminProviders(@RequestParam(defaultValue = "PENDING_REVIEW") String status) {
        if ("KICKED".equalsIgnoreCase(status)) {
            return ResponseEntity.ok(adminService.listKickedProviders());
        }
        if ("ACTIVE".equalsIgnoreCase(status)) {
            return ResponseEntity.ok(adminService.listActiveProviders());
        }
        return ResponseEntity.ok(adminService.listPendingProviders());
    }

    @GetMapping("/admin/providers/{providerId}")
    public ResponseEntity<AdminDtos.PendingProviderDto> getPendingProvider(@PathVariable Long providerId) {
        return ResponseEntity.ok(adminService.getPendingProvider(providerId));
    }

    @PostMapping("/admin/providers/{providerId}/approve")
    public ResponseEntity<ProviderDtos.ProviderProfileDto> approveProvider(@PathVariable Long providerId) {
        return ResponseEntity.ok(adminService.approveProvider(providerId));
    }

    @PostMapping("/admin/providers/{providerId}/reject")
    public ResponseEntity<ProviderDtos.ProviderProfileDto> rejectProvider(
            @PathVariable Long providerId,
            @Valid @RequestBody AdminDtos.RejectOrKickRequest request
    ) {
        return ResponseEntity.ok(adminService.rejectProvider(providerId, request.reason()));
    }

    @PostMapping("/admin/providers/{providerId}/kick")
    public ResponseEntity<Void> kickProvider(
            @PathVariable Long providerId,
            @Valid @RequestBody AdminDtos.RejectOrKickRequest request
    ) {
        adminService.kickProvider(providerId, request.reason());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/admin/providers/{providerId}/restore")
    public ResponseEntity<Void> restoreProvider(@PathVariable Long providerId) {
        adminService.restoreProvider(providerId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/admin/students")
    public ResponseEntity<?> listAdminStudents(@RequestParam(defaultValue = "KICKED") String status) {
        if ("ACTIVE".equalsIgnoreCase(status)) {
            return ResponseEntity.ok(adminService.listActiveStudents());
        }
        return ResponseEntity.ok(adminService.listKickedStudents());
    }

    @PostMapping("/admin/students/{studentId}/kick")
    public ResponseEntity<Void> kickStudent(
            @PathVariable Long studentId,
            @Valid @RequestBody AdminDtos.RejectOrKickRequest request
    ) {
        adminService.kickStudent(studentId, request.reason());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/admin/students/{studentId}/restore")
    public ResponseEntity<Void> restoreStudent(@PathVariable Long studentId) {
        adminService.restoreStudent(studentId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/students")
    public ResponseEntity<CommonDtos.PaginatedResponse<StudentDtos.StudentProfileDto>> listStudents(
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return ResponseEntity.ok(adminService.listStudents(search, page, size));
    }

    @GetMapping("/students/{studentId}")
    public ResponseEntity<AdminDtos.AdminStudentDetailDto> getStudentDetail(@PathVariable Long studentId) {
        return ResponseEntity.ok(adminService.getStudentDetail(studentId));
    }

    @GetMapping("/students/{studentId}/enrollments")
    public ResponseEntity<List<StudentDtos.StudentEnrollmentDto>> getStudentEnrollments(
            @PathVariable Long studentId,
            @RequestParam(required = false) EnrollmentStatus status
    ) {
        return ResponseEntity.ok(adminService.getStudentEnrollments(studentId, status));
    }
}
