import { useMemo } from 'react'
import { RiCloseLine } from '@remixicon/react'

import {
  ProjectList1,
  type ProjectListCourseItem,
} from '@/components/project-list1'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type {
  CatalogCourse,
  CatalogProvider,
} from '@/features/student/courses/student-courses-data'

interface AllCoursesSectionProps {
  courses: CatalogCourse[]
  providers: CatalogProvider[]
  enrolledCourseIds: Set<string>
  uncoveredSkillKeys: Set<string>
  courseSearch: string
  onCourseSearchChange: (value: string) => void
  selectedProviderId: string
  onProviderChange: (providerId: string) => void
  selectedSkills: string[]
  onToggleSkill: (skill: string) => void
  onClearFilters: () => void
  onEnroll: (course: CatalogCourse) => void
  onInspectCourse: (course: CatalogCourse) => void
}

export function AllCoursesSection({
  courses,
  providers,
  enrolledCourseIds,
  courseSearch,
  onCourseSearchChange,
  selectedProviderId,
  onProviderChange,
  selectedSkills,
  onToggleSkill,
  onClearFilters,
  onEnroll,
  onInspectCourse,
}: AllCoursesSectionProps) {
  const approvedProviders = useMemo(
    () => providers.filter((p) => p.approved),
    [providers],
  )

  const availableCourses = useMemo(
    () => courses.filter((course) => course.status === 'AVAILABLE'),
    [courses],
  )

  const coursesById = useMemo(
    () => new Map(availableCourses.map((c) => [c.id, c])),
    [availableCourses],
  )

  const prefilteredCourses = useMemo(() => {
    const selectedSkillKeys = selectedSkills.map((s) => s.trim().toLowerCase())

    return availableCourses.filter((course) => {
      if (
        selectedProviderId !== 'all' &&
        course.providerId !== selectedProviderId
      ) {
        return false
      }
      if (selectedSkillKeys.length > 0) {
        const courseSkillKeys = new Set(
          course.skills.map((s) => s.trim().toLowerCase()),
        )
        if (!selectedSkillKeys.some((key) => courseSkillKeys.has(key))) {
          return false
        }
      }
      return true
    })
  }, [availableCourses, selectedProviderId, selectedSkills])

  const projectItems = useMemo<ProjectListCourseItem[]>(
    () =>
      prefilteredCourses.map((course) => ({
        id: course.id,
        title: course.name,
        code: `${course.level} · ${course.id.toUpperCase()}`,
        providerName: course.providerName,
        description: course.description,
        status: enrolledCourseIds.has(course.id) ? 'Enrolled' : 'Available',
        level: course.level,
        durationDays: course.durationDays,
        rating: course.avgRating,
        enrolledCount: course.enrolledCount,
        videosCount: course.videosCount,
        materialsCount: course.materialsCount,
        skills: course.skills,
        healthPercent: Math.round(course.avgRating * 20),
        healthLabel: 'Course rating',
      })),
    [enrolledCourseIds, prefilteredCourses],
  )

  const providerLabelMap = useMemo(() => {
    const map: Record<string, string> = { all: 'All course providers' }
    for (const provider of approvedProviders) {
      map[provider.id] = provider.name
    }
    return map
  }, [approvedProviders])

  const hasExternalFilters =
    selectedProviderId !== 'all' || selectedSkills.length > 0

  const headerExtra = (
    <div className="flex flex-wrap items-center gap-2">
      <Select
        value={selectedProviderId}
        onValueChange={(value) => {
          if (value) onProviderChange(value)
        }}
      >
        <SelectTrigger
          className="w-full sm:w-[220px]"
          aria-label="Filter by provider"
        >
          <SelectValue>
            {(value: string | null) =>
              providerLabelMap[value ?? 'all'] ?? 'All course providers'
            }
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectLabel>Course Providers</SelectLabel>
            <SelectItem value="all">All course providers</SelectItem>
            {approvedProviders.map((provider) => (
              <SelectItem key={provider.id} value={provider.id}>
                {provider.name}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>

      {selectedSkills.map((skill) => (
        <Badge
          key={skill}
          variant="secondary"
          className="h-7 gap-1 pr-1 text-xs"
        >
          {skill}
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            onClick={() => onToggleSkill(skill)}
            aria-label={`Remove ${skill} filter`}
            className="size-4 rounded-full"
          >
            <RiCloseLine className="size-3" />
          </Button>
        </Badge>
      ))}
    </div>
  )

  return (
    <ProjectList1
      title="Course Catalog"
      courses={projectItems}
      searchQuery={courseSearch}
      onSearchQueryChange={onCourseSearchChange}
      onSelectCourse={(courseId) => {
        const found = coursesById.get(courseId)
        if (found) onInspectCourse(found)
      }}
      onActionCourse={(courseId) => {
        const found = coursesById.get(courseId)
        if (found) onEnroll(found)
      }}
      actionLabel="Enroll"
      defaultStatuses={['Available', 'Enrolled']}
      hasExternalFilters={hasExternalFilters}
      onResetExternalFilters={onClearFilters}
      headerExtra={headerExtra}
    />
  )
}
