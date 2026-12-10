package com.beluga.beluga.service;

import com.beluga.beluga.domain.entity.Student;
import com.beluga.beluga.domain.entity.StudentCertificate;
import com.beluga.beluga.domain.entity.StudentProject;
import com.beluga.beluga.domain.entity.StudentResume;
import com.beluga.beluga.dto.StudentDtos;
import com.beluga.beluga.repository.StudentCertificateRepository;
import com.beluga.beluga.repository.StudentProjectRepository;
import com.beluga.beluga.repository.StudentResumeRepository;
import com.beluga.beluga.security.CurrentUserService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
@RequiredArgsConstructor
public class StudentPortfolioService {

    private final CurrentUserService currentUserService;
    private final StudentCertificateRepository certificateRepository;
    private final StudentProjectRepository projectRepository;
    private final StudentResumeRepository resumeRepository;
    private final SkillService skillService;
    private final DtoMapper mapper;

    @Transactional(readOnly = true)
    public List<StudentDtos.StudentCertificateDto> listMyCertificates() {
        Student student = currentUserService.requireStudent();
        return certificateRepository.findByStudentUserIdOrderByIssuedAtDesc(student.getUserId()).stream()
                .map(mapper::toCertificateDto)
                .toList();
    }

    @Transactional
    public StudentDtos.StudentCertificateDto addExternalCertificate(StudentDtos.CreateExternalCertificateRequest req) {
        Student student = currentUserService.requireStudent();
        StudentCertificate saved = certificateRepository.save(StudentCertificate.builder()
                .student(student)
                .title(req.title().trim())
                .issuerName(req.issuer().trim())
                .certificateKey(req.credentialUrl().trim())
                .external(true)
                .issuedAt(Instant.now())
                .build());
        return mapper.toCertificateDto(saved);
    }

    @Transactional(readOnly = true)
    public List<StudentDtos.StudentProjectDto> listMyProjects() {
        Student student = currentUserService.requireStudent();
        return projectRepository.findByStudentUserIdOrderByCreatedAtDesc(student.getUserId()).stream()
                .map(mapper::toProjectDto)
                .toList();
    }

    @Transactional
    public StudentDtos.StudentProjectDto addProject(StudentDtos.CreateProjectRequest req) {
        Student student = currentUserService.requireStudent();
        StudentProject saved = projectRepository.save(StudentProject.builder()
                .student(student)
                .title(req.title().trim())
                .description(req.description())
                .projectUrl(req.projectUrl())
                .repoUrl(req.repoUrl())
                .skills(skillService.resolveSkills(req.skills()))
                .build());
        return mapper.toProjectDto(saved);
    }

    @Transactional(readOnly = true)
    public List<StudentDtos.StudentResumeDto> listMyResumes() {
        Student student = currentUserService.requireStudent();
        return resumeRepository.findByStudentUserIdOrderByUploadedAtDesc(student.getUserId()).stream()
                .map(mapper::toResumeDto)
                .toList();
    }

    @Transactional
    public StudentDtos.StudentResumeDto addResume(StudentDtos.CreateResumeRequest req) {
        Student student = currentUserService.requireStudent();
        if (req.isPrimary()) {
            List<StudentResume> existing = resumeRepository.findByStudentUserIdOrderByUploadedAtDesc(student.getUserId());
            existing.forEach(r -> r.setPrimaryResume(false));
            resumeRepository.saveAll(existing);
        }
        StudentResume saved = resumeRepository.save(StudentResume.builder()
                .student(student)
                .label(req.label().trim())
                .fileName(req.fileName().trim())
                .targetRole(req.targetRole())
                .fileKey("/uploads/resumes/" + student.getUserId() + "/" + req.fileName().trim())
                .primaryResume(req.isPrimary())
                .build());
        return mapper.toResumeDto(saved);
    }
}
