package com.beluga.beluga.dto;

import com.beluga.beluga.domain.enums.CouponStatus;
import com.beluga.beluga.domain.enums.EnrollmentStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public final class StudentDtos {

    private StudentDtos() {}

    public record StudentEducationDto(
            String id,
            String qualification,
            String institution,
            String fieldOfStudy,
            String startYear,
            String endYear,
            String gradeOrPercentage
    ) {}

    public record StudentProfileDto(
            String id,
            String email,
            String name,
            LocalDate dateOfBirth,
            String lastQualification,
            List<StudentEducationDto> educations,
            String primaryPhone,
            String secondaryPhone,
            String employmentStatus,
            String employer,
            String currentRole,
            CommonDtos.AddressDto presentAddress,
            CommonDtos.AddressDto permanentAddress,
            boolean sameAsPresentAddress
    ) {}

    public record UpdateStudentProfileRequest(
            String name,
            LocalDate dateOfBirth,
            String lastQualification,
            List<StudentEducationDto> educations,
            String primaryPhone,
            String secondaryPhone,
            String employmentStatus,
            String employer,
            String currentRole,
            @Valid CommonDtos.AddressDto presentAddress,
            @Valid CommonDtos.AddressDto permanentAddress,
            Boolean sameAsPresentAddress
    ) {}

    public record StudentEnrollmentDto(
            String id,
            String courseId,
            String courseName,
            String providerName,
            EnrollmentStatus status,
            int progressPercent,
            String lastWatchedVideoId,
            String lastWatchedVideoTitle,
            String certificateId,
            String certificateUrl,
            String kickReason,
            boolean rejoinRequested,
            boolean providerUntrusted,
            String trustAlertMessage,
            boolean remedyEligible,
            String remedyClaimedCourseName,
            boolean isFreeReplacement
    ) {}

    public record ProgressUpdateRequest(
            @Min(0) @Max(100) int progressPercent,
            Long lastWatchedVideoId
    ) {}

    public record RejoinRequestPayload(
            String message
    ) {}

    public record StudentCertificateDto(
            String id,
            String title,
            String issuer,
            String source,
            Instant issuedAt,
            String credentialUrl,
            String courseId
    ) {}

    public record CreateExternalCertificateRequest(
            @NotBlank String title,
            @NotBlank String issuer,
            @NotBlank String credentialUrl
    ) {}

    public record StudentProjectDto(
            String id,
            String title,
            String description,
            String projectUrl,
            String repoUrl,
            List<String> skills
    ) {}

    public record CreateProjectRequest(
            @NotBlank String title,
            String description,
            String projectUrl,
            String repoUrl,
            List<String> skills
    ) {}

    public record StudentResumeDto(
            String id,
            String label,
            String fileName,
            String targetRole,
            Instant uploadedAt,
            boolean isPrimary
    ) {}

    public record CreateResumeRequest(
            @NotBlank String label,
            @NotBlank String fileName,
            String targetRole,
            boolean isPrimary
    ) {}

    public record StudentCouponDto(
            String id,
            String code,
            int discountPercent,
            CouponStatus status,
            Instant expiresAt,
            String sourceCourseName
    ) {}

    public record RedeemCouponRequest(
            @NotBlank String code,
            @NotNull Long courseId
    ) {}

    public record AlternativeCourseOfferDto(
            String id,
            String courseName,
            String providerName,
            List<String> matchedSkills,
            int durationDays
    ) {}

    public record ClaimAlternativeRequest(
            @NotNull Long replacementCourseId
    ) {}

    public record AddTargetRoleRequest(
            @NotNull Long roleId
    ) {}

    public record SkillSummaryDto(
            int totalSkillScore,
            List<String> acquiredSkills,
            Map<String, Integer> roleSkillCounts
    ) {}
}
