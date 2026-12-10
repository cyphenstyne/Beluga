package com.beluga.beluga.controller;

import com.beluga.beluga.domain.enums.CourseStatus;
import com.beluga.beluga.dto.AdminDtos;
import com.beluga.beluga.dto.CommonDtos;
import com.beluga.beluga.dto.ProviderDtos;
import com.beluga.beluga.service.CatalogQueryService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
public class PublicController {

    private final CatalogQueryService catalogQueryService;

    @GetMapping("/public/highlights")
    public ResponseEntity<Map<String, Long>> highlights() {
        return ResponseEntity.ok(catalogQueryService.highlights());
    }

    @GetMapping("/roles")
    public ResponseEntity<List<CommonDtos.CareerRoleDto>> listRoles(
            @RequestParam(required = false) BigDecimal minPayLpa,
            @RequestParam(required = false) BigDecimal maxPayLpa,
            @RequestParam(required = false) BigDecimal minExp,
            @RequestParam(required = false) BigDecimal maxExp,
            @RequestParam(required = false) String search
    ) {
        return ResponseEntity.ok(catalogQueryService.listRoles(minPayLpa, maxPayLpa, minExp, maxExp, search));
    }

    @GetMapping("/courses")
    public ResponseEntity<CommonDtos.PaginatedResponse<ProviderDtos.CourseDto>> listCourses(
            @RequestParam(required = false) Long providerId,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String skill,
            @RequestParam(defaultValue = "AVAILABLE") CourseStatus status,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return ResponseEntity.ok(catalogQueryService.listCourses(providerId, search, skill, status, page, size));
    }

    @GetMapping("/courses/{courseId}")
    public ResponseEntity<ProviderDtos.CourseDto> getCourse(@PathVariable Long courseId) {
        return ResponseEntity.ok(catalogQueryService.getCourse(courseId));
    }

    @GetMapping("/providers")
    public ResponseEntity<CommonDtos.PaginatedResponse<ProviderDtos.ProviderProfileDto>> listProviders(
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return ResponseEntity.ok(catalogQueryService.listProviders(search, page, size));
    }

    @GetMapping("/providers/{providerId}")
    public ResponseEntity<AdminDtos.AdminProviderSnapshotDto> getProvider(@PathVariable Long providerId) {
        return ResponseEntity.ok(catalogQueryService.getProviderSnapshot(providerId));
    }

    @GetMapping("/providers/{providerId}/courses")
    public ResponseEntity<List<ProviderDtos.CourseDto>> getProviderCourses(
            @PathVariable Long providerId,
            @RequestParam(required = false) CourseStatus status
    ) {
        return ResponseEntity.ok(catalogQueryService.getProviderCourses(providerId, status));
    }
}
