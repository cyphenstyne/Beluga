package com.beluga.beluga.seed;

import com.beluga.beluga.domain.entity.Address;
import com.beluga.beluga.domain.entity.CareerRole;
import com.beluga.beluga.domain.entity.Course;
import com.beluga.beluga.domain.entity.CourseMaterial;
import com.beluga.beluga.domain.entity.CourseProvider;
import com.beluga.beluga.domain.entity.CourseVideo;
import com.beluga.beluga.domain.entity.Enrollment;
import com.beluga.beluga.domain.entity.Skill;
import com.beluga.beluga.domain.entity.Student;
import com.beluga.beluga.domain.entity.StudentEducation;
import com.beluga.beluga.domain.entity.Trainer;
import com.beluga.beluga.domain.entity.User;
import com.beluga.beluga.domain.enums.AccountStatus;
import com.beluga.beluga.domain.enums.ApprovalStatus;
import com.beluga.beluga.domain.enums.CourseDifficulty;
import com.beluga.beluga.domain.enums.CourseStatus;
import com.beluga.beluga.domain.enums.EnrollmentStatus;
import com.beluga.beluga.domain.enums.ProviderType;
import com.beluga.beluga.domain.enums.QualificationLevel;
import com.beluga.beluga.domain.enums.UserRole;
import com.beluga.beluga.repository.CareerRoleRepository;
import com.beluga.beluga.repository.CourseProviderRepository;
import com.beluga.beluga.repository.CourseRepository;
import com.beluga.beluga.repository.EnrollmentRepository;
import com.beluga.beluga.repository.StudentRepository;
import com.beluga.beluga.repository.TrainerRepository;
import com.beluga.beluga.repository.UserRepository;
import com.beluga.beluga.service.SkillService;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Component
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final StudentRepository studentRepository;
    private final CourseProviderRepository providerRepository;
    private final TrainerRepository trainerRepository;
    private final CareerRoleRepository careerRoleRepository;
    private final CourseRepository courseRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final SkillService skillService;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(String... args) {
        User admin = ensureDefaultAdmin();
        backfillStudentPublicIds();
        if (userRepository.count() > 1) {
            return; // Keep existing persistent H2 data across restarts
        }

        // 2. Seed Skills & Career Roles
        Set<Skill> backendSkills = skillService.resolveSkills(List.of("Java", "Spring Boot", "PostgreSQL", "REST APIs", "Docker"));
        Set<Skill> cloudSkills = skillService.resolveSkills(List.of("AWS", "Kubernetes", "Terraform", "Docker", "Linux"));
        Set<Skill> frontendSkills = skillService.resolveSkills(List.of("TypeScript", "React", "Tailwind CSS", "Next.js"));

        CareerRole backendRole = careerRoleRepository.save(CareerRole.builder()
                .title("Backend Engineer")
                .description("Design resilient REST APIs, data models, and distributed services.")
                .minPayLpa(new BigDecimal("10.00"))
                .maxPayLpa(new BigDecimal("22.00"))
                .experienceYearsRequired(new BigDecimal("1.5"))
                .skills(backendSkills)
                .build());

        CareerRole cloudRole = careerRoleRepository.save(CareerRole.builder()
                .title("Cloud DevOps Engineer")
                .description("Automate infrastructure, CI/CD pipelines, and container orchestration.")
                .minPayLpa(new BigDecimal("12.00"))
                .maxPayLpa(new BigDecimal("26.00"))
                .experienceYearsRequired(new BigDecimal("2.0"))
                .skills(cloudSkills)
                .build());

        careerRoleRepository.save(CareerRole.builder()
                .title("Frontend Engineer")
                .description("Build accessible, high-performance web applications with React & TypeScript.")
                .minPayLpa(new BigDecimal("8.00"))
                .maxPayLpa(new BigDecimal("18.00"))
                .experienceYearsRequired(new BigDecimal("1.0"))
                .skills(frontendSkills)
                .build());

        // 3. Seed Approved Provider
        User providerUser = userRepository.save(User.builder()
                .email("ops@apexcloud.academy")
                .username("apexcloud")
                .passwordHash(passwordEncoder.encode("Provider@123"))
                .role(UserRole.COURSE_PROVIDER)
                .status(AccountStatus.ACTIVE)
                .build());

        Address providerAddress = Address.builder()
                .addressLine("42 Cyber Park, Sector 5")
                .city("Kolkata")
                .district("North 24 Parganas")
                .state("West Bengal")
                .pincode("700091")
                .build();

        CourseProvider apexProvider = providerRepository.save(CourseProvider.builder()
                .user(providerUser)
                .name("ApexCloud Academy")
                .ownerName("Rohan Sen")
                .providerType(ProviderType.PRIVATE)
                .primaryPhone("+91-9830011223")
                .websiteUrl("https://apexcloud.academy")
                .address(providerAddress)
                .approvalStatus(ApprovalStatus.APPROVED)
                .approvedBy(admin.getId())
                .approvedAt(Instant.now())
                .build());

        // Pending Provider for Admin Review queue
        User pendingProviderUser = userRepository.save(User.builder()
                .email("hello@skillforge.org")
                .username("skillforge")
                .passwordHash(passwordEncoder.encode("Provider@123"))
                .role(UserRole.COURSE_PROVIDER)
                .status(AccountStatus.PENDING_REVIEW)
                .build());

        providerRepository.save(CourseProvider.builder()
                .user(pendingProviderUser)
                .name("SkillForge Institute")
                .ownerName("Meera Nair")
                .providerType(ProviderType.GOVERNMENT)
                .primaryPhone("+91-9845099887")
                .websiteUrl("https://skillforge.org")
                .address(Address.builder()
                        .addressLine("18 Tech Hub Road")
                        .city("Bengaluru")
                        .district("Bengaluru Urban")
                        .state("Karnataka")
                        .pincode("560001")
                        .build())
                .approvalStatus(ApprovalStatus.PENDING_REVIEW)
                .build());

        // 4. Seed Trainer
        Trainer trainer = trainerRepository.save(Trainer.builder()
                .provider(apexProvider)
                .fullName("Ananya Roy")
                .qualifications("M.Tech CSE, AWS Certified Solutions Architect")
                .primaryPhone("+91-9830044556")
                .address(providerAddress)
                .build());

        // 5. Seed Courses
        Course springCourse = Course.builder()
                .provider(apexProvider)
                .name("Spring Boot & PostgreSQL Microservices")
                .description("Build production-grade REST APIs with Spring Boot, JPA, and PostgreSQL.")
                .level(CourseDifficulty.INTERMEDIATE)
                .durationDays(45)
                .status(CourseStatus.AVAILABLE)
                .skills(backendSkills)
                .trainers(Set.of(trainer))
                .build();
        springCourse.getMaterials().add(CourseMaterial.builder()
                .course(springCourse)
                .title("Spring Security & JWT Architecture Guide")
                .fileName("spring-security-jwt.pdf")
                .fileKey("/materials/spring-security-jwt.pdf")
                .sizeBytes(1_240_000)
                .build());
        springCourse.getVideos().add(CourseVideo.builder()
                .course(springCourse)
                .title("01. Project Setup & Layered Architecture")
                .fileName("01-setup.mp4")
                .fileKey("/videos/01-setup.mp4")
                .sequenceOrder(1)
                .fileSizeBytes(24_500_000)
                .durationLabel("18:40")
                .build());
        springCourse.getVideos().add(CourseVideo.builder()
                .course(springCourse)
                .title("02. JPA Entities & Migrations")
                .fileName("02-jpa.mp4")
                .fileKey("/videos/02-jpa.mp4")
                .sequenceOrder(2)
                .fileSizeBytes(31_200_000)
                .durationLabel("24:15")
                .build());
        springCourse = courseRepository.save(springCourse);

        courseRepository.save(Course.builder()
                .provider(apexProvider)
                .name("Cloud Native Kubernetes & Terraform")
                .description("Provision multi-environment cloud clusters and deploy containerized apps.")
                .level(CourseDifficulty.ADVANCED)
                .durationDays(60)
                .status(CourseStatus.AVAILABLE)
                .skills(cloudSkills)
                .trainers(Set.of(trainer))
                .build());

        // 6. Seed Student
        User studentUser = userRepository.save(User.builder()
                .email("amitendu.dev@beluga.local")
                .username("amitendu")
                .passwordHash(passwordEncoder.encode("Student@123"))
                .role(UserRole.STUDENT)
                .status(AccountStatus.ACTIVE)
                .build());

        Address studentAddress = Address.builder()
                .addressLine("12 Lake View Road")
                .city("Kolkata")
                .district("Kolkata")
                .state("West Bengal")
                .pincode("700029")
                .build();

        Student student = Student.builder()
                .user(studentUser)
                .fullName("Amitendu Das")
                .dateOfBirth(LocalDate.of(2002, 5, 14))
                .lastQualification(QualificationLevel.UNDERGRAD)
                .primaryPhone("+91-9876543210")
                .employmentStatus("STUDENT")
                .presentAddress(studentAddress)
                .permanentAddress(studentAddress)
                .sameAsPresentAddress(true)
                .targetRoles(Set.of(backendRole, cloudRole))
                .skills(skillService.resolveSkills(List.of("Java", "React")))
                .build();
        student.getEducations().add(StudentEducation.builder()
                .student(student)
                .qualification(QualificationLevel.UNDERGRAD)
                .institution("Techno India University")
                .fieldOfStudy("Computer Science")
                .startYear("2021")
                .endYear("2025")
                .gradeOrPercentage("8.9 CGPA")
                .build());
        student = studentRepository.save(student);

        // 7. Seed Enrollment
        enrollmentRepository.save(Enrollment.builder()
                .student(student)
                .course(springCourse)
                .status(EnrollmentStatus.IN_PROGRESS)
                .progressPercent(35)
                .lastWatchedVideo(springCourse.getVideos().get(0))
                .build());
    }

    private void backfillStudentPublicIds() {
        List<Student> missing = studentRepository.findAll().stream()
                .filter(s -> s.getPublicId() == null || s.getPublicId().isBlank())
                .peek(s -> s.setPublicId("S-" + UUID.randomUUID()))
                .toList();
        if (!missing.isEmpty()) {
            studentRepository.saveAll(missing);
        }
    }

    private User ensureDefaultAdmin() {
        return userRepository.findByEmailIgnoreCase("admin@beluga.local")
                .map(existing -> {
                    existing.setUsername("admin");
                    existing.setPasswordHash(passwordEncoder.encode("admin"));
                    existing.setStatus(AccountStatus.ACTIVE);
                    return userRepository.save(existing);
                })
                .orElseGet(() -> userRepository.save(User.builder()
                        .email("admin@beluga.local")
                        .username("admin")
                        .passwordHash(passwordEncoder.encode("admin"))
                        .role(UserRole.ADMIN)
                        .status(AccountStatus.ACTIVE)
                        .build()));
    }
}
