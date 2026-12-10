package com.beluga.beluga.service;

import com.beluga.beluga.domain.entity.Address;
import com.beluga.beluga.domain.entity.CareerRole;
import com.beluga.beluga.domain.entity.CertificationCoupon;
import com.beluga.beluga.domain.entity.Course;
import com.beluga.beluga.domain.entity.CourseKick;
import com.beluga.beluga.domain.entity.CourseMaterial;
import com.beluga.beluga.domain.entity.CourseProvider;
import com.beluga.beluga.domain.entity.CourseReview;
import com.beluga.beluga.domain.entity.CourseVideo;
import com.beluga.beluga.domain.entity.Enrollment;
import com.beluga.beluga.domain.entity.PlatformFeedback;
import com.beluga.beluga.domain.entity.Skill;
import com.beluga.beluga.domain.entity.Student;
import com.beluga.beluga.domain.entity.StudentCertificate;
import com.beluga.beluga.domain.entity.StudentEducation;
import com.beluga.beluga.domain.entity.StudentProject;
import com.beluga.beluga.domain.entity.StudentResume;
import com.beluga.beluga.domain.entity.Trainer;
import com.beluga.beluga.domain.enums.CouponStatus;
import com.beluga.beluga.domain.enums.CourseStatus;
import com.beluga.beluga.dto.CommonDtos;
import com.beluga.beluga.dto.FeedbackDtos;
import com.beluga.beluga.dto.ProviderDtos;
import com.beluga.beluga.dto.StudentDtos;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Component
public class DtoMapper {

    public record CourseStats(double avgRating, long enlistedCount) {
        public static final CourseStats EMPTY = new CourseStats(0.0, 0L);
    }

    public record EnrollmentContext(
            Optional<StudentCertificate> certificate,
            Optional<CourseKick> latestKick,
            boolean rejoinRequested,
            Optional<CertificationCoupon> coupon
    ) {}

    public CommonDtos.AddressDto toAddressDto(Address address) {
        if (address == null) {
            return new CommonDtos.AddressDto("", "", "", "", "");
        }
        return new CommonDtos.AddressDto(
                address.getAddressLine(),
                address.getCity(),
                address.getDistrict(),
                address.getState(),
                address.getPincode()
        );
    }

    public Address toAddress(CommonDtos.AddressDto dto) {
        if (dto == null) {
            return Address.builder()
                    .addressLine("Not Provided")
                    .city("Not Provided")
                    .district("Not Provided")
                    .state("Not Provided")
                    .pincode("000000")
                    .build();
        }
        return Address.builder()
                .addressLine(dto.addressLine())
                .city(dto.city())
                .district(dto.district())
                .state(dto.state())
                .pincode(dto.pincode())
                .build();
    }

    public CommonDtos.CareerRoleDto toCareerRoleDto(CareerRole role) {
        BigDecimal avgPay = role.getMinPayLpa()
                .add(role.getMaxPayLpa())
                .divide(BigDecimal.valueOf(2), 2, RoundingMode.HALF_UP);
        return new CommonDtos.CareerRoleDto(
                String.valueOf(role.getId()),
                role.getTitle(),
                role.getDescription(),
                role.getSkills().stream().map(Skill::getName).toList(),
                avgPay,
                role.getMinPayLpa(),
                role.getMaxPayLpa(),
                role.getExperienceYearsRequired()
        );
    }

    public StudentDtos.StudentProfileDto toStudentProfileDto(Student s) {
        List<StudentDtos.StudentEducationDto> educations = s.getEducations().stream()
                .map(this::toEducationDto)
                .toList();
        return new StudentDtos.StudentProfileDto(
                s.getPublicId() != null ? s.getPublicId() : String.valueOf(s.getUserId()),
                s.getUser().getEmail(),
                s.getFullName() != null ? s.getFullName() : "",
                s.getDateOfBirth(),
                s.getLastQualification().getJsonValue(),
                educations,
                s.getPrimaryPhone() != null ? s.getPrimaryPhone() : "",
                s.getSecondaryPhone(),
                s.getEmploymentStatus() != null ? s.getEmploymentStatus() : "STUDENT",
                s.getEmployer(),
                s.getCurrentJobRole() != null ? s.getCurrentJobRole() : "",
                toAddressDto(s.getPresentAddress()),
                s.isSameAsPresentAddress() ? toAddressDto(s.getPresentAddress()) : toAddressDto(s.getPermanentAddress()),
                s.isSameAsPresentAddress()
        );
    }

    public StudentDtos.StudentEducationDto toEducationDto(StudentEducation e) {
        return new StudentDtos.StudentEducationDto(
                String.valueOf(e.getId()),
                e.getQualification().getJsonValue(),
                e.getInstitution(),
                e.getFieldOfStudy(),
                e.getStartYear(),
                e.getEndYear(),
                e.getGradeOrPercentage()
        );
    }

    public ProviderDtos.ProviderProfileDto toProviderProfileDto(CourseProvider p) {
        return new ProviderDtos.ProviderProfileDto(
                String.valueOf(p.getUserId()),
                p.getUser().getEmail(),
                p.getName(),
                p.getOwnerName(),
                p.getProviderType(),
                p.getPrimaryPhone(),
                p.getSecondaryPhone(),
                p.getWebsiteUrl(),
                toAddressDto(p.getAddress())
        );
    }

    public ProviderDtos.CourseDto toCourseDto(Course c, CourseStats stats) {
        boolean untrusted = c.getStatus() == CourseStatus.SUSPENDED_UNTRUSTED_PROVIDER;
        String trustMessage = untrusted
                ? "This course provider was removed from the platform. You can claim a free replacement course and a 95% off certification coupon."
                : null;
        return new ProviderDtos.CourseDto(
                String.valueOf(c.getId()),
                String.valueOf(c.getProvider().getUserId()),
                c.getProvider().getName(),
                c.getName(),
                c.getDescription(),
                c.getLevel().getLabel(),
                c.getDurationDays(),
                Math.round(stats.avgRating() * 10.0) / 10.0,
                c.getStatus(),
                c.getSkills().stream().map(Skill::getName).toList(),
                c.getCertificateTemplateKey(),
                c.getCertificateFileName(),
                c.getCertificateSizeBytes(),
                c.getMaterials().stream().map(this::toMaterialDto).toList(),
                c.getVideos().stream().map(this::toVideoDto).toList(),
                stats.enlistedCount(),
                untrusted,
                trustMessage
        );
    }

    public ProviderDtos.CourseMaterialDto toMaterialDto(CourseMaterial m) {
        return new ProviderDtos.CourseMaterialDto(
                String.valueOf(m.getId()),
                m.getTitle(),
                m.getFileName(),
                m.getFileKey(),
                m.getSizeBytes()
        );
    }

    public ProviderDtos.CourseVideoDto toVideoDto(CourseVideo v) {
        return new ProviderDtos.CourseVideoDto(
                String.valueOf(v.getId()),
                v.getTitle(),
                v.getSequenceOrder(),
                v.getFileName(),
                v.getFileKey(),
                v.getFileSizeBytes(),
                v.getDurationLabel()
        );
    }

    public StudentDtos.StudentEnrollmentDto toEnrollmentDto(Enrollment e, EnrollmentContext ctx) {
        Course course = e.getCourse();
        boolean untrusted = course.getStatus() == CourseStatus.SUSPENDED_UNTRUSTED_PROVIDER;
        String trustMsg = untrusted
                ? "This course provider is no longer trusted on Beluga. Your earned certificates remain valid, and you can claim a free replacement course."
                : null;
        boolean remedyEligible = untrusted && ctx.coupon().isEmpty();
        String remedyClaimedCourseName = ctx.coupon()
                .map(CertificationCoupon::getReplacementEnrollment)
                .map(rep -> rep.getCourse().getName())
                .orElse(null);

        return new StudentDtos.StudentEnrollmentDto(
                String.valueOf(e.getId()),
                String.valueOf(course.getId()),
                course.getName(),
                course.getProvider().getName(),
                e.getStatus(),
                e.getProgressPercent(),
                e.getLastWatchedVideo() != null ? String.valueOf(e.getLastWatchedVideo().getId()) : null,
                e.getLastWatchedVideo() != null ? e.getLastWatchedVideo().getTitle() : null,
                ctx.certificate().map(c -> String.valueOf(c.getId())).orElse(null),
                ctx.certificate().map(StudentCertificate::getCertificateKey).orElse(null),
                ctx.latestKick().map(CourseKick::getReason).orElse(null),
                ctx.rejoinRequested(),
                untrusted,
                trustMsg,
                remedyEligible,
                remedyClaimedCourseName,
                e.isFreeReplacement()
        );
    }

    public StudentDtos.StudentCertificateDto toCertificateDto(StudentCertificate c) {
        String issuer = c.isExternal()
                ? c.getIssuerName()
                : c.getCourse().getProvider().getName();
        return new StudentDtos.StudentCertificateDto(
                String.valueOf(c.getId()),
                c.getTitle(),
                issuer,
                c.isExternal() ? "EXTERNAL" : "COURSE",
                c.getIssuedAt(),
                c.getCertificateKey(),
                c.getCourse() != null ? String.valueOf(c.getCourse().getId()) : null
        );
    }

    public StudentDtos.StudentCouponDto toCouponDto(CertificationCoupon c) {
        CouponStatus status;
        if (c.getUsedAt() != null) {
            status = CouponStatus.USED;
        } else if (c.getExpiresAt() != null && c.getExpiresAt().isBefore(Instant.now())) {
            status = CouponStatus.EXPIRED;
        } else {
            status = CouponStatus.ACTIVE;
        }
        return new StudentDtos.StudentCouponDto(
                String.valueOf(c.getId()),
                c.getCode(),
                c.getDiscountPercent(),
                status,
                c.getExpiresAt(),
                c.getSourceEnrollment().getCourse().getName()
        );
    }

    public StudentDtos.StudentProjectDto toProjectDto(StudentProject p) {
        return new StudentDtos.StudentProjectDto(
                String.valueOf(p.getId()),
                p.getTitle(),
                p.getDescription(),
                p.getProjectUrl(),
                p.getRepoUrl(),
                p.getSkills().stream().map(Skill::getName).toList()
        );
    }

    public StudentDtos.StudentResumeDto toResumeDto(StudentResume r) {
        return new StudentDtos.StudentResumeDto(
                String.valueOf(r.getId()),
                r.getLabel(),
                r.getFileName(),
                r.getTargetRole(),
                r.getUploadedAt(),
                r.isPrimaryResume()
        );
    }

    public ProviderDtos.TrainerDto toTrainerDto(Trainer t, List<String> courseIds, double avgRating) {
        return new ProviderDtos.TrainerDto(
                String.valueOf(t.getId()),
                t.getFullName(),
                t.getQualifications(),
                t.getPrimaryPhone(),
                t.getSecondaryPhone(),
                toAddressDto(t.getAddress()),
                courseIds,
                Math.round(avgRating * 10.0) / 10.0
        );
    }

    public FeedbackDtos.FeedbackDto toFeedbackDto(PlatformFeedback f) {
        return new FeedbackDtos.FeedbackDto(
                String.valueOf(f.getId()),
                String.valueOf(f.getUser().getId()),
                f.getUser().getEmail(),
                f.getFeedbackType(),
                f.getTargetType(),
                f.getTargetId() != null ? String.valueOf(f.getTargetId()) : null,
                f.getContent(),
                f.getStatus(),
                f.getCreatedAt()
        );
    }

    public FeedbackDtos.CourseReviewDto toCourseReviewDto(CourseReview r) {
        return new FeedbackDtos.CourseReviewDto(
                String.valueOf(r.getId()),
                String.valueOf(r.getStudent().getUserId()),
                r.getStudent().getFullName(),
                String.valueOf(r.getCourse().getId()),
                r.getRating(),
                r.getComment(),
                r.getCreatedAt()
        );
    }
}
