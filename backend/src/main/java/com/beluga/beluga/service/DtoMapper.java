package com.beluga.beluga.service;

import com.beluga.beluga.domain.entity.Address;
import com.beluga.beluga.domain.entity.CareerRole;
import com.beluga.beluga.domain.entity.CertificationCoupon;
import com.beluga.beluga.domain.entity.Course;
import com.beluga.beluga.domain.entity.CourseKick;
import com.beluga.beluga.domain.entity.CourseMaterial;
import com.beluga.beluga.domain.entity.CourseProvider;
import com.beluga.beluga.domain.entity.CourseVideo;
import com.beluga.beluga.domain.entity.Enrollment;
import com.beluga.beluga.domain.entity.Skill;
import com.beluga.beluga.domain.entity.Student;
import com.beluga.beluga.domain.entity.StudentCertificate;
import com.beluga.beluga.domain.entity.StudentEducation;
import com.beluga.beluga.domain.entity.Trainer;
import com.beluga.beluga.domain.enums.CouponStatus;
import com.beluga.beluga.domain.enums.CourseStatus;
import com.beluga.beluga.domain.enums.EnrollmentStatus;
import com.beluga.beluga.domain.enums.RejoinRequestStatus;
import com.beluga.beluga.dto.CommonDtos;
import com.beluga.beluga.dto.ProviderDtos;
import com.beluga.beluga.dto.StudentDtos;
import com.beluga.beluga.repository.CertificationCouponRepository;
import com.beluga.beluga.repository.CourseKickRepository;
import com.beluga.beluga.repository.CourseRejoinRequestRepository;
import com.beluga.beluga.repository.CourseReviewRepository;
import com.beluga.beluga.repository.EnrollmentRepository;
import com.beluga.beluga.repository.StudentCertificateRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Component
@RequiredArgsConstructor
public class DtoMapper {

    private final CourseReviewRepository reviewRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final StudentCertificateRepository certificateRepository;
    private final CourseKickRepository courseKickRepository;
    private final CourseRejoinRequestRepository rejoinRequestRepository;
    private final CertificationCouponRepository couponRepository;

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

    public ProviderDtos.CourseDto toCourseDto(Course c) {
        boolean untrusted = c.getStatus() == CourseStatus.SUSPENDED_UNTRUSTED_PROVIDER;
        String trustMessage = untrusted
                ? "This course provider was removed from the platform. You can claim a free replacement course and a 95% off certification coupon."
                : null;
        double avgRating = reviewRepository.averageRatingForCourse(c.getId());
        long enlisted = enrollmentRepository.countByCourseId(c.getId());
        return new ProviderDtos.CourseDto(
                String.valueOf(c.getId()),
                String.valueOf(c.getProvider().getUserId()),
                c.getProvider().getName(),
                c.getName(),
                c.getDescription(),
                c.getLevel().getLabel(),
                c.getDurationDays(),
                Math.round(avgRating * 10.0) / 10.0,
                c.getStatus(),
                c.getSkills().stream().map(Skill::getName).toList(),
                c.getCertificateTemplateKey(),
                c.getCertificateFileName(),
                c.getCertificateSizeBytes(),
                c.getMaterials().stream().map(this::toMaterialDto).toList(),
                c.getVideos().stream().map(this::toVideoDto).toList(),
                enlisted,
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

    public StudentDtos.StudentEnrollmentDto toEnrollmentDto(Enrollment e) {
        Course course = e.getCourse();
        boolean untrusted = course.getStatus() == CourseStatus.SUSPENDED_UNTRUSTED_PROVIDER;
        String trustMsg = untrusted
                ? "This course provider is no longer trusted on Beluga. Your earned certificates remain valid, and you can claim a free replacement course."
                : null;
        Optional<StudentCertificate> cert = certificateRepository.findByStudentUserIdAndCourseId(
                e.getStudent().getUserId(), course.getId()
        );
        Optional<CourseKick> kick = e.getStatus() == EnrollmentStatus.KICKED
                ? courseKickRepository.findTopByEnrollmentIdOrderByKickedAtDesc(e.getId())
                : Optional.empty();
        boolean rejoinRequested = e.getStatus() == EnrollmentStatus.KICKED
                && rejoinRequestRepository.existsByEnrollmentIdAndStatus(e.getId(), RejoinRequestStatus.PENDING);

        Optional<CertificationCoupon> coupon = couponRepository.findBySourceEnrollmentId(e.getId());
        boolean remedyEligible = untrusted && coupon.isEmpty();
        String remedyClaimedCourseName = coupon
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
                cert.map(c -> String.valueOf(c.getId())).orElse(null),
                cert.map(StudentCertificate::getCertificateKey).orElse(null),
                kick.map(CourseKick::getReason).orElse(null),
                rejoinRequested,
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
}
