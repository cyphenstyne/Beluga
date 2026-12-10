package com.beluga.beluga.service;

import com.beluga.beluga.domain.entity.Student;
import com.beluga.beluga.domain.entity.StudentEducation;
import com.beluga.beluga.domain.enums.QualificationLevel;
import com.beluga.beluga.dto.StudentDtos;
import com.beluga.beluga.exception.ApiException;
import com.beluga.beluga.repository.StudentRepository;
import com.beluga.beluga.security.CurrentUserService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Year;

@Service
@RequiredArgsConstructor
public class StudentProfileService {

    private final CurrentUserService currentUserService;
    private final StudentRepository studentRepository;
    private final DtoMapper mapper;

    @Transactional(readOnly = true)
    public StudentDtos.StudentProfileDto getMyProfile() {
        return mapper.toStudentProfileDto(currentUserService.requireStudent());
    }

    @Transactional
    public StudentDtos.StudentProfileDto updateMyProfile(StudentDtos.UpdateStudentProfileRequest req) {
        Student student = currentUserService.requireStudent();
        if (req.name() != null && !req.name().isBlank()) {
            student.setFullName(req.name().trim());
        }
        if (req.dateOfBirth() != null) {
            student.setDateOfBirth(req.dateOfBirth());
        }
        if (req.lastQualification() != null && !req.lastQualification().isBlank()) {
            student.setLastQualification(QualificationLevel.fromValue(req.lastQualification()));
        }
        if (req.educations() != null) {
            student.getEducations().clear();
            for (StudentDtos.StudentEducationDto edu : req.educations()) {
                student.getEducations().add(StudentEducation.builder()
                        .student(student)
                        .qualification(QualificationLevel.fromValue(edu.qualification()))
                        .institution(edu.institution() != null ? edu.institution().trim() : "")
                        .fieldOfStudy(edu.fieldOfStudy() != null ? edu.fieldOfStudy().trim() : "")
                        .startYear(edu.startYear() != null ? edu.startYear().trim() : "")
                        .endYear(edu.endYear() != null ? edu.endYear().trim() : "")
                        .gradeOrPercentage(edu.gradeOrPercentage() != null && !edu.gradeOrPercentage().isBlank()
                                ? edu.gradeOrPercentage().trim()
                                : null)
                        .build());
            }
            if (!student.getEducations().isEmpty()) {
                student.setLastQualification(student.getEducations().get(0).getQualification());
            }
        }
        if (req.primaryPhone() != null && !req.primaryPhone().isBlank()) {
            student.setPrimaryPhone(req.primaryPhone().trim());
        }
        if (req.secondaryPhone() != null) {
            student.setSecondaryPhone(req.secondaryPhone().isBlank() ? null : req.secondaryPhone().trim());
        }
        if (req.employmentStatus() != null && !req.employmentStatus().isBlank()) {
            String empStatus = req.employmentStatus().trim();
            boolean isEmployed = "EMPLOYED".equalsIgnoreCase(empStatus)
                    || "FREELANCE / SELF-EMPLOYED".equalsIgnoreCase(empStatus);
            if (isEmployed && hasFutureGraduationYear(student)) {
                throw ApiException.badRequest(
                        "Students with a future graduation year cannot be marked as Employed."
                );
            }
            student.setEmploymentStatus(empStatus);
            if (!isEmployed) {
                student.setEmployer(null);
            }
        }
        if (req.employer() != null) {
            boolean isEmployed = "EMPLOYED".equalsIgnoreCase(student.getEmploymentStatus())
                    || "FREELANCE / SELF-EMPLOYED".equalsIgnoreCase(student.getEmploymentStatus());
            student.setEmployer(isEmployed && !req.employer().isBlank() ? req.employer().trim() : null);
        }
        if (req.currentRole() != null) {
            student.setCurrentJobRole(req.currentRole().isBlank() ? null : req.currentRole().trim());
        }
        if (req.presentAddress() != null) {
            student.setPresentAddress(mapper.toAddress(req.presentAddress()));
        }
        if (req.sameAsPresentAddress() != null) {
            student.setSameAsPresentAddress(req.sameAsPresentAddress());
        }
        if (student.isSameAsPresentAddress()) {
            student.setPermanentAddress(student.getPresentAddress());
        } else if (req.permanentAddress() != null) {
            student.setPermanentAddress(mapper.toAddress(req.permanentAddress()));
        }
        return mapper.toStudentProfileDto(studentRepository.save(student));
    }

    private boolean hasFutureGraduationYear(Student student) {
        int currentYear = Year.now().getValue();
        return student.getEducations().stream().anyMatch(edu -> {
            try {
                return Integer.parseInt(edu.getEndYear().trim()) > currentYear;
            } catch (Exception e) {
                return false;
            }
        });
    }
}
