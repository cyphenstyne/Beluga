package com.beluga.beluga;

import com.beluga.beluga.domain.entity.Address;
import com.beluga.beluga.domain.entity.Course;
import com.beluga.beluga.domain.entity.CourseProvider;
import com.beluga.beluga.domain.entity.Student;
import com.beluga.beluga.domain.entity.User;
import com.beluga.beluga.domain.enums.CourseDifficulty;
import com.beluga.beluga.domain.enums.CourseStatus;
import com.beluga.beluga.domain.enums.ProviderType;
import com.beluga.beluga.domain.enums.UserRole;
import com.beluga.beluga.dto.ProviderDtos;
import com.beluga.beluga.dto.StudentDtos;
import com.beluga.beluga.service.DtoMapper;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;

class DtoMapperTests {

    private final DtoMapper mapper = new DtoMapper();

    @Test
    void studentProfileUsesPublicIdAndNonNullStrings() {
        User user = User.builder().id(10L).email("s@beluga.local").role(UserRole.STUDENT).build();
        Student student = Student.builder()
                .userId(10L)
                .user(user)
                .publicId("S-11111111-2222-3333-4444-555555555555")
                .fullName("Asha")
                .dateOfBirth(LocalDate.of(2003, 4, 10))
                .primaryPhone("+91-9000000001")
                .employmentStatus("STUDENT")
                .currentJobRole(null)
                .presentAddress(Address.builder().addressLine("1 Main").city("Kolkata").district("Kolkata").state("WB").pincode("700001").build())
                .build();

        StudentDtos.StudentProfileDto dto = mapper.toStudentProfileDto(student);
        assertThat(dto.id()).isEqualTo("S-11111111-2222-3333-4444-555555555555");
        assertThat(dto.currentRole()).isEmpty();
    }

    @Test
    void suspendedCourseSetsUntrustedFlag() {
        User user = User.builder().id(20L).email("p@beluga.local").role(UserRole.COURSE_PROVIDER).build();
        CourseProvider provider = CourseProvider.builder()
                .userId(20L)
                .user(user)
                .name("Test Academy")
                .ownerName("Owner")
                .providerType(ProviderType.PRIVATE)
                .primaryPhone("+91-9000000002")
                .build();
        Course course = Course.builder()
                .id(5L)
                .provider(provider)
                .name("Java")
                .description("Core Java")
                .level(CourseDifficulty.BEGINNER)
                .durationDays(30)
                .status(CourseStatus.SUSPENDED_UNTRUSTED_PROVIDER)
                .build();

        ProviderDtos.CourseDto dto = mapper.toCourseDto(course, new DtoMapper.CourseStats(4.5, 12));
        assertThat(dto.providerUntrusted()).isTrue();
        assertThat(dto.avgRating()).isEqualTo(4.5);
        assertThat(dto.enlistedCount()).isEqualTo(12L);
    }
}
