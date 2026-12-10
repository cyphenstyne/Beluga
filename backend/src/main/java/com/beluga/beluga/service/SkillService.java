package com.beluga.beluga.service;

import com.beluga.beluga.domain.entity.CareerRole;
import com.beluga.beluga.domain.entity.Course;
import com.beluga.beluga.domain.entity.Skill;
import com.beluga.beluga.domain.entity.Student;
import com.beluga.beluga.domain.enums.CourseStatus;
import com.beluga.beluga.dto.CommonDtos;
import com.beluga.beluga.dto.ProviderDtos;
import com.beluga.beluga.dto.StudentDtos;
import com.beluga.beluga.exception.ApiException;
import com.beluga.beluga.repository.CareerRoleRepository;
import com.beluga.beluga.repository.CourseRepository;
import com.beluga.beluga.repository.SkillRepository;
import com.beluga.beluga.repository.StudentRepository;
import com.beluga.beluga.security.CurrentUserService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class SkillService {

    private final SkillRepository skillRepository;
    private final CareerRoleRepository careerRoleRepository;
    private final StudentRepository studentRepository;
    private final CourseRepository courseRepository;
    private final CurrentUserService currentUserService;
    private final ReadModelLoader readModelLoader;
    private final DtoMapper mapper;

    @Transactional
    public Set<Skill> resolveSkills(List<String> names) {
        Set<Skill> resolved = new LinkedHashSet<>();
        if (names == null) {
            return resolved;
        }
        for (String raw : names) {
            if (raw == null || raw.isBlank()) {
                continue;
            }
            String trimmed = raw.trim();
            Skill skill = skillRepository.findByNameIgnoreCase(trimmed)
                    .orElseGet(() -> skillRepository.save(Skill.builder().name(trimmed).build()));
            resolved.add(skill);
        }
        return resolved;
    }

    @Transactional(readOnly = true)
    public List<CommonDtos.CareerRoleDto> listTargetRoles() {
        Student student = currentUserService.requireStudent();
        return student.getTargetRoles().stream().map(mapper::toCareerRoleDto).toList();
    }

    @Transactional
    public List<CommonDtos.CareerRoleDto> addTargetRole(Long roleId) {
        Student student = currentUserService.requireStudent();
        CareerRole role = careerRoleRepository.findById(roleId)
                .orElseThrow(() -> ApiException.notFound("Career role not found."));
        student.getTargetRoles().add(role);
        studentRepository.save(student);
        return student.getTargetRoles().stream().map(mapper::toCareerRoleDto).toList();
    }

    @Transactional
    public void removeTargetRole(Long roleId) {
        Student student = currentUserService.requireStudent();
        student.getTargetRoles().removeIf(r -> r.getId().equals(roleId));
        studentRepository.save(student);
    }

    @Transactional(readOnly = true)
    public StudentDtos.SkillSummaryDto getSkillSummary() {
        Student student = currentUserService.requireStudent();
        Set<String> acquired = student.getSkills().stream().map(Skill::getName).collect(Collectors.toSet());
        Map<String, Integer> roleCounts = new LinkedHashMap<>();
        for (CareerRole role : student.getTargetRoles()) {
            int matched = (int) role.getSkills().stream().filter(s -> acquired.contains(s.getName())).count();
            roleCounts.put(role.getTitle(), matched);
        }
        return new StudentDtos.SkillSummaryDto(acquired.size() * 10, acquired.stream().sorted().toList(), roleCounts);
    }

    @Transactional(readOnly = true)
    public List<ProviderDtos.CourseDto> recommendCourses() {
        Student student = currentUserService.requireStudent();
        Set<String> acquired = student.getSkills().stream().map(Skill::getName).collect(Collectors.toSet());
        Set<String> missingRoleSkills = student.getTargetRoles().stream()
                .flatMap(r -> r.getSkills().stream())
                .map(Skill::getName)
                .filter(name -> !acquired.contains(name))
                .collect(Collectors.toSet());

        List<Course> matchedCourses = courseRepository
                .searchCourses(CourseStatus.AVAILABLE, null, null, null, PageRequest.of(0, 20))
                .getContent().stream()
                .filter(c -> missingRoleSkills.isEmpty() || c.getSkills().stream().anyMatch(s -> missingRoleSkills.contains(s.getName())))
                .limit(6)
                .toList();
        return readModelLoader.mapCourses(matchedCourses);
    }
}
