import { useEffect, useMemo, useState } from 'react'
import { RiLineChartLine } from '@remixicon/react'
import { toast } from 'sonner'

import {
  ContributionGraph1,
  type ContributionActivityEntry,
} from '@/components/contribution-graph1'
import { CollapsibleSummarySection } from '@/components/shared/CollapsibleSummarySection'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  formatStudyDuration,
  type StudentUpcomingItem,
  type StudyConsistencyPoint,
} from '@/features/student/dashboard/student-dashboard-data'
import { UpcomingScheduleCard } from '@/features/student/dashboard/UpcomingScheduleCard'
import {
  STUDENT_STORE_UPDATED_EVENT,
  loadStudentCertificates,
  loadStudentResumes,
  loadStudentUpcomingItems,
  saveStudentUpcomingItems,
} from '@/features/student/student-store'
import type { StudentCertificate, StudentResume } from '@/types/student'

interface StudyOverviewSectionProps {
  data: ReadonlyArray<StudyConsistencyPoint>
}

export function StudyOverviewSection({ data }: StudyOverviewSectionProps) {
  const [upcomingItems, setUpcomingItems] = useState<StudentUpcomingItem[]>(
    loadStudentUpcomingItems,
  )
  const [certificates, setCertificates] = useState<StudentCertificate[]>(
    loadStudentCertificates,
  )
  const [resumes, setResumes] = useState<StudentResume[]>(loadStudentResumes)

  useEffect(() => {
    const syncStore = () => {
      setUpcomingItems(loadStudentUpcomingItems())
      setCertificates(loadStudentCertificates())
      setResumes(loadStudentResumes())
    }
    window.addEventListener(STUDENT_STORE_UPDATED_EVENT, syncStore)
    return () => {
      window.removeEventListener(STUDENT_STORE_UPDATED_EVENT, syncStore)
    }
  }, [])

  const activityEntries = useMemo<ContributionActivityEntry[]>(() => {
    const entries: ContributionActivityEntry[] = data.map((point) => ({
      date: point.date,
      minutes: point.minutes,
      lessonsCompleted: point.lessonsCompleted,
      activities: point.lessonsCompleted,
    }))

    for (const item of upcomingItems) {
      if (item.completed && item.dateKey) {
        entries.push({ date: item.dateKey.slice(0, 10), activities: 1 })
      }
    }

    for (const cert of certificates) {
      if (cert.issuedAt) {
        entries.push({ date: cert.issuedAt.slice(0, 10), activities: 1 })
      }
    }

    for (const resume of resumes) {
      if (resume.uploadedAt) {
        entries.push({ date: resume.uploadedAt.slice(0, 10), activities: 1 })
      }
    }

    return entries
  }, [certificates, data, resumes, upcomingItems])

  const summaryText = useMemo(() => {
    const activeDays = data.filter((point) => point.minutes > 0).length
    const totalMinutes = data.reduce((sum, point) => sum + point.minutes, 0)
    const pendingUpcoming = upcomingItems.filter((item) => !item.completed).length
    return `${activeDays}/${data.length} active days · ${formatStudyDuration(totalMinutes)} studied · ${pendingUpcoming} upcoming`
  }, [data, upcomingItems])

  const handleAddUpcomingItem = (nextItem: Omit<StudentUpcomingItem, 'id'>) => {
    const created: StudentUpcomingItem = {
      ...nextItem,
      id: `up-${Date.now()}`,
    }
    setUpcomingItems((prev) => {
      const next = [created, ...prev]
      saveStudentUpcomingItems(next)
      return next
    })
    toast.success(`Added "${created.title}" to upcoming schedule.`)
  }

  const handleToggleComplete = (id: string) => {
    setUpcomingItems((prev) => {
      const next = prev.map((item) =>
        item.id === id ? { ...item, completed: !item.completed } : item,
      )
      saveStudentUpcomingItems(next)
      return next
    })
  }

  const handleRemoveItem = (id: string) => {
    setUpcomingItems((prev) => {
      const next = prev.filter((item) => item.id !== id)
      saveStudentUpcomingItems(next)
      return next
    })
    toast.success('Removed item from upcoming schedule.')
  }

  return (
    <CollapsibleSummarySection
      storageKey="beluga-summary-student-consistency"
      title="Study Consistency & Upcoming"
      summary={summaryText}
    >
      <div className="grid grid-cols-1 gap-4 @xl/main:grid-cols-[minmax(0,1fr)_300px] @3xl/main:grid-cols-[minmax(0,1fr)_340px]">
        <Card className="flex h-full min-w-0 flex-col">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <RiLineChartLine className="size-4 text-primary" />
              Study Consistency
            </CardTitle>
            <CardDescription>
              Daily study minutes and learning milestones across the year
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col justify-center">
            <ContributionGraph1
              activity={activityEntries}
              showHeader={false}
            />
          </CardContent>
        </Card>
        <div className="min-w-0">
          <UpcomingScheduleCard
            items={upcomingItems}
            onAddItem={handleAddUpcomingItem}
            onToggleComplete={handleToggleComplete}
            onRemoveItem={handleRemoveItem}
          />
        </div>
      </div>
    </CollapsibleSummarySection>
  )
}
