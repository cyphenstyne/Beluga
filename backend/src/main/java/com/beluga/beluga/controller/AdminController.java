package com.beluga.beluga.controller;

import com.beluga.beluga.dto.AdminDtos;
import com.beluga.beluga.dto.ProviderDtos;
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

@RestController
@RequestMapping("/api/v1/admin")
@RequiredArgsConstructor
public class AdminController {

    private final AdminService adminService;

    @GetMapping("/providers")
    public ResponseEntity<?> listAdminProviders(@RequestParam(defaultValue = "PENDING_REVIEW") String status) {
        if ("KICKED".equalsIgnoreCase(status)) {
            return ResponseEntity.ok(adminService.listKickedProviders());
        }
        if ("ACTIVE".equalsIgnoreCase(status)) {
            return ResponseEntity.ok(adminService.listActiveProviders());
        }
        return ResponseEntity.ok(adminService.listPendingProviders());
    }

    @GetMapping("/providers/{providerId}")
    public ResponseEntity<AdminDtos.PendingProviderDto> getPendingProvider(@PathVariable Long providerId) {
        return ResponseEntity.ok(adminService.getPendingProvider(providerId));
    }

    @PostMapping("/providers/{providerId}/approve")
    public ResponseEntity<ProviderDtos.ProviderProfileDto> approveProvider(@PathVariable Long providerId) {
        return ResponseEntity.ok(adminService.approveProvider(providerId));
    }

    @PostMapping("/providers/{providerId}/reject")
    public ResponseEntity<ProviderDtos.ProviderProfileDto> rejectProvider(
            @PathVariable Long providerId,
            @Valid @RequestBody AdminDtos.RejectOrKickRequest request
    ) {
        return ResponseEntity.ok(adminService.rejectProvider(providerId, request.reason()));
    }

    @PostMapping("/providers/{providerId}/kick")
    public ResponseEntity<Void> kickProvider(
            @PathVariable Long providerId,
            @Valid @RequestBody AdminDtos.RejectOrKickRequest request
    ) {
        adminService.kickProvider(providerId, request.reason());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/providers/{providerId}/restore")
    public ResponseEntity<Void> restoreProvider(@PathVariable Long providerId) {
        adminService.restoreProvider(providerId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/students")
    public ResponseEntity<?> listAdminStudents(@RequestParam(defaultValue = "KICKED") String status) {
        if ("ACTIVE".equalsIgnoreCase(status)) {
            return ResponseEntity.ok(adminService.listActiveStudents());
        }
        return ResponseEntity.ok(adminService.listKickedStudents());
    }

    @PostMapping("/students/{studentId}/kick")
    public ResponseEntity<Void> kickStudent(
            @PathVariable Long studentId,
            @Valid @RequestBody AdminDtos.RejectOrKickRequest request
    ) {
        adminService.kickStudent(studentId, request.reason());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/students/{studentId}/restore")
    public ResponseEntity<Void> restoreStudent(@PathVariable Long studentId) {
        adminService.restoreStudent(studentId);
        return ResponseEntity.noContent().build();
    }
}
