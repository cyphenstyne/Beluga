import { useMemo } from 'react'

import {
  ProjectList1,
  type CourseListStatus,
  type ProjectListCourseItem,
} from '@/components/project-list1'
import type { CourseStatus, ProviderCourse } from '@/types/provider'

interface ProviderCourseListSectionProps {
  courses: ProviderCourse[]
  onSelectCourse: (courseId: string) => void
  onUploadCover?: (courseId: string, coverImageUrl: string) => void
  onOpenAddCourse: () => void
}

function mapProviderCourseStatus(status: CourseStatus): CourseListStatus {
  if (status === 'AVAILABLE') return 'Available'
  if (status === 'DISCONTINUED') return 'Discontinued'
  return 'Suspended'
}

export function ProviderCourseListSection({
  courses,
  onSelectCourse,
  onUploadCover,
  onOpenAddCourse,
}: ProviderCourseListSectionProps) {
  const projectItems = useMemo<ProjectListCourseItem[]>(
    () =>
      courses.map((course) => {
        const enlistedCount = course.students.filter(
          (student) => student.status === 'ENLISTED',
        ).length
        return {
          id: course.id,
          title: course.name,
          code: `${course.level} · ${course.id.toUpperCase()}`,
          providerName: 'Published Course',
          description: course.description,
          status: mapProviderCourseStatus(course.status),
          level: course.level,
          durationDays: course.durationDays,
          rating: course.avgRating,
          enrolledCount: enlistedCount,
          videosCount: course.videos.length,
          materialsCount: course.materials.length,
          skills: course.skills,
          healthPercent: Math.round(course.avgRating * 20),
          healthLabel: 'Course rating',
          coverImage: course.coverImageUrl ?? undefined,
        }
      }),
    [courses],
  )

  return (
    <ProjectList1
      title="Provider Courses"
      courses={projectItems}
      onSelectCourse={onSelectCourse}
      onUploadCover={onUploadCover}
      onAddCourse={onOpenAddCourse}
      addLabel="Add Course"
      defaultStatuses={['Available', 'Discontinued', 'Suspended']}
    />
  )
}
