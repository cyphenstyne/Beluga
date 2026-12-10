import * as React from 'react'
import { useDeferredValue, useMemo, useRef, useState } from 'react'
import {
  RiAddLine,
  RiBookOpenLine,
  RiEqualizerLine,
  RiImageAddLine,
  RiRestartLine,
  RiSearchLine,
  RiStarFill,
} from '@remixicon/react'
import type { CSSProperties } from 'react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'

export type CourseListStatus =
  | 'Available'
  | 'Enrolled'
  | 'Discontinued'
  | 'Suspended'

export type CourseListLevel = 'Beginner' | 'Intermediate' | 'Advanced'

export interface ProjectListCourseItem {
  id: string
  title: string
  code: string
  providerName: string
  description: string
  status: CourseListStatus
  level: CourseListLevel
  durationDays: number
  rating: number
  enrolledCount: number
  videosCount: number
  materialsCount: number
  skills: string[]
  healthPercent: number
  healthLabel?: string
  coverImage?: string
}

const DEFAULT_ILLUSTRATIONS = Array.from(
  { length: 12 },
  (_, i) =>
    `https://cdn.shadcnblocks.com/shadcnblocks/image-set/modern/project-backgrounds/${i + 1}.png`,
)

function getDefaultIllustration(id: string): string {
  let hash = 0
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0
  }
  return DEFAULT_ILLUSTRATIONS[hash % DEFAULT_ILLUSTRATIONS.length]
}

type SortOption = 'popular' | 'rating' | 'duration' | 'name-asc' | 'name-desc'
type LevelFilter = 'all' | CourseListLevel
type DurationWindowFilter = 'all' | '14' | '30'

interface CoverConfig {
  accentClassName: string
  hueA: number
  hueB: number
  hueC: number
  alphaA: number
  alphaB: number
}

const COVER_PRESETS: CoverConfig[] = [
  {
    accentClassName: 'bg-amber-400/90',
    hueA: 3,
    hueB: 213,
    hueC: 292,
    alphaA: 0.62,
    alphaB: 0.32,
  },
  {
    accentClassName: 'bg-sky-400/90',
    hueA: 234,
    hueB: 194,
    hueC: 165,
    alphaA: 0.42,
    alphaB: 0.24,
  },
  {
    accentClassName: 'bg-emerald-400/90',
    hueA: 152,
    hueB: 183,
    hueC: 124,
    alphaA: 0.36,
    alphaB: 0.2,
  },
  {
    accentClassName: 'bg-fuchsia-300/90',
    hueA: 295,
    hueB: 22,
    hueC: 258,
    alphaA: 0.34,
    alphaB: 0.2,
  },
  {
    accentClassName: 'bg-cyan-300/90',
    hueA: 205,
    hueB: 276,
    hueC: 227,
    alphaA: 0.34,
    alphaB: 0.22,
  },
  {
    accentClassName: 'bg-rose-300/90',
    hueA: 352,
    hueB: 24,
    hueC: 326,
    alphaA: 0.36,
    alphaB: 0.18,
  },
]

function getCoverConfig(id: string): CoverConfig {
  let hash = 0
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0
  }
  return COVER_PRESETS[hash % COVER_PRESETS.length]
}

function getCoverStyle(cover: CoverConfig): CSSProperties {
  const baseFrom = `hsl(${cover.hueA} 34% 31%)`
  const baseVia = `hsl(${cover.hueB} 36% 24%)`
  const baseTo = `hsl(${cover.hueC} 34% 19%)`
  const planeA = `hsla(${cover.hueA} 78% 70% / ${Math.min(0.52, cover.alphaA)})`
  const planeB = `hsla(${cover.hueB} 72% 68% / ${Math.min(0.38, cover.alphaB + 0.08)})`

  return {
    backgroundImage: [
      `linear-gradient(112deg, ${planeA} 0%, transparent 38%)`,
      `linear-gradient(154deg, transparent 22%, ${planeB} 58%, transparent 100%)`,
      'linear-gradient(180deg, rgba(255,255,255,0.16) 0%, transparent 46%)',
      `linear-gradient(135deg, ${baseFrom} 0%, ${baseVia} 48%, ${baseTo} 100%)`,
    ].join(', '),
  }
}

const SORT_LABELS: Record<SortOption, string> = {
  popular: 'Most Popular',
  rating: 'Highest Rated',
  duration: 'Shortest Duration',
  'name-asc': 'Name A-Z',
  'name-desc': 'Name Z-A',
}

const LEVEL_LABELS: Record<LevelFilter, string> = {
  all: 'All levels',
  Beginner: 'Beginner',
  Intermediate: 'Intermediate',
  Advanced: 'Advanced',
}

const mutedControlClassName =
  'border-border bg-background text-foreground hover:bg-accent hover:text-accent-foreground'

const STATUS_OPTIONS: CourseListStatus[] = [
  'Available',
  'Enrolled',
  'Discontinued',
  'Suspended',
]

function MetaLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-[11px] font-medium text-muted-foreground">
      {children}
    </span>
  )
}

function MetaValue({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-sm font-medium text-foreground">{children}</span>
  )
}

function MetaSub({ children }: { children: React.ReactNode }) {
  return <span className="text-[11px] text-muted-foreground">{children}</span>
}

function HealthBar({ value }: { value: number }) {
  const color =
    value >= 70
      ? 'bg-emerald-500'
      : value >= 40
        ? 'bg-amber-500'
        : 'bg-red-500'
  return (
    <div className="flex items-center gap-2.5">
      <div className="h-1.5 flex-1 rounded-full bg-muted">
        <div
          className={cn('h-full rounded-full', color)}
          style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
        />
      </div>
      <span className="text-sm font-semibold text-foreground tabular-nums">
        {value}%
      </span>
    </div>
  )
}

function CourseCardLarge({
  course,
  onSelectCourse,
  onUploadCover,
  className,
}: {
  course: ProjectListCourseItem
  onSelectCourse?: (id: string) => void
  onUploadCover?: (courseId: string, coverImageUrl: string) => void
  className?: string
}) {
  const cover = getCoverConfig(course.id)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [imageFailed, setImageFailed] = useState(false)
  const illustrationSrc = course.coverImage || getDefaultIllustration(course.id)

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || !onUploadCover) return
    if (!file.type.startsWith('image/')) {
      toast.error('Please select a valid image file (PNG, JPG, WebP).')
      return
    }
    if (file.size > 4 * 1024 * 1024) {
      toast.error('Cover image must be 4 MB or smaller.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageFailed(false)
        onUploadCover(course.id, reader.result)
      }
    }
    reader.onerror = () => {
      toast.error('Failed to read the selected image.')
    }
    reader.readAsDataURL(file)
  }

  return (
    <Card
      onClick={onSelectCourse ? () => onSelectCourse(course.id) : undefined}
      className={cn(
        'group w-full gap-0 overflow-hidden rounded-xl border border-border/70 bg-card py-0 shadow-none ring-0 transition-colors',
        onSelectCourse && 'cursor-pointer hover:border-border',
        className,
      )}
    >
      <div className="relative h-[160px] w-full overflow-hidden">
        <div
          style={getCoverStyle(cover)}
          className="absolute inset-0 size-full transition-transform duration-500 group-hover:scale-105"
        />
        {!imageFailed ? (
          <img
            src={illustrationSrc}
            alt=""
            onError={() => setImageFailed(true)}
            className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />

        <div className="absolute inset-0 flex flex-col justify-between px-5 pt-4 pb-4">
          <div className="flex justify-end">
            {onUploadCover ? (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleFileChange}
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  aria-label={`Upload cover illustration for ${course.title}`}
                  onClick={(event) => {
                    event.stopPropagation()
                    fileInputRef.current?.click()
                  }}
                  className="h-7 gap-1.5 rounded-md border-0 bg-black/45 px-2.5 text-xs text-white shadow-none backdrop-blur-xs hover:bg-black/65"
                >
                  <RiImageAddLine className="size-3.5" />
                  <span>Upload</span>
                </Button>
              </>
            ) : null}
          </div>

          <div className="min-w-0">
            <div className="mb-1.5 flex items-center gap-2">
              <div
                className={cn('h-4 w-1 rounded-full', cover.accentClassName)}
              />
              <span className="truncate text-[11px] font-medium tracking-[0.18em] text-white/75 uppercase">
                {course.code}
              </span>
            </div>
            <h3 className="truncate text-lg font-semibold text-white">
              {course.title}
            </h3>
          </div>
        </div>
      </div>

      <CardContent className="space-y-4 p-5 dark:bg-muted/30">
        <div className="grid grid-cols-2 gap-x-4 gap-y-3">
          <div className="min-w-0 space-y-0.5">
            <MetaLabel>Provider</MetaLabel>
            <div className="flex items-baseline gap-1.5">
              <MetaValue>
                <span className="block truncate">{course.providerName}</span>
              </MetaValue>
            </div>
          </div>
          <div className="space-y-0.5">
            <MetaLabel>Level</MetaLabel>
            <div className="flex items-baseline gap-1.5">
              <MetaValue>{course.level}</MetaValue>
              <MetaSub>{course.durationDays}d</MetaSub>
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <MetaLabel>{course.healthLabel ?? 'Course rating'}</MetaLabel>
            <span className="truncate text-[11px] text-muted-foreground">
              {course.skills.slice(0, 2).join(' · ')}
            </span>
          </div>
          <HealthBar value={course.healthPercent} />
        </div>

        <div className="grid grid-cols-2 gap-x-4 gap-y-3 border-t border-border/60 pt-3.5">
          <div className="space-y-0.5">
            <MetaLabel>Content</MetaLabel>
            <div className="flex items-baseline gap-1.5">
              <MetaValue>
                {course.videosCount} videos · {course.materialsCount} docs
              </MetaValue>
            </div>
            <MetaSub>{course.durationDays} days program</MetaSub>
          </div>
          <div className="space-y-0.5">
            <MetaLabel>Community</MetaLabel>
            <div className="flex items-center gap-1">
              <RiStarFill className="size-3.5 text-amber-500" />
              <MetaValue>{course.rating.toFixed(1)}</MetaValue>
            </div>
            <MetaSub>{course.enrolledCount} enrolled</MetaSub>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}



export interface ProjectList1Props {
  title?: string
  courses: ProjectListCourseItem[]
  searchQuery?: string
  onSearchQueryChange?: (value: string) => void
  onSelectCourse?: (courseId: string) => void
  onUploadCover?: (courseId: string, coverImageUrl: string) => void
  onActionCourse?: (courseId: string) => void
  actionLabel?: string
  onAddCourse?: () => void
  addLabel?: string
  defaultStatuses?: CourseListStatus[]
  onResetExternalFilters?: () => void
  hasExternalFilters?: boolean
  headerExtra?: React.ReactNode
  className?: string
}

export function ProjectList1({
  title = 'Courses',
  courses,
  searchQuery: controlledSearch,
  onSearchQueryChange,
  onSelectCourse,
  onUploadCover,
  onActionCourse: _onActionCourse,
  actionLabel: _actionLabel = 'Enroll',
  onAddCourse,
  addLabel = 'Add Course',
  defaultStatuses,
  onResetExternalFilters,
  hasExternalFilters = false,
  headerExtra,
  className,
}: ProjectList1Props) {
  const initialStatuses = useMemo<CourseListStatus[]>(
    () => defaultStatuses ?? ['Available', 'Enrolled'],
    [defaultStatuses],
  )
  const [internalSearch, setInternalSearch] = useState('')
  const searchQuery =
    controlledSearch !== undefined ? controlledSearch : internalSearch
  const setSearchQuery = onSearchQueryChange ?? setInternalSearch

  const [sortOption, setSortOption] = useState<SortOption>('popular')
  const [levelFilter, setLevelFilter] = useState<LevelFilter>('all')
  const [durationWindow, setDurationWindow] =
    useState<DurationWindowFilter>('all')
  const [statusFilter, setStatusFilter] =
    useState<CourseListStatus[]>(initialStatuses)
  const deferredSearchQuery = useDeferredValue(searchQuery)

  const availableStatuses = useMemo(() => {
    const present = new Set(courses.map((c) => c.status))
    return STATUS_OPTIONS.filter((status) => present.has(status))
  }, [courses])

  const isDefaultStatuses =
    statusFilter.length === initialStatuses.length &&
    initialStatuses.every((s) => statusFilter.includes(s))

  const hasFiltersApplied =
    hasExternalFilters ||
    deferredSearchQuery.trim().length > 0 ||
    sortOption !== 'popular' ||
    levelFilter !== 'all' ||
    durationWindow !== 'all' ||
    !isDefaultStatuses

  const activeFilterCount =
    (levelFilter !== 'all' ? 1 : 0) +
    (durationWindow !== 'all' ? 1 : 0) +
    (!isDefaultStatuses ? 1 : 0)

  const toggleStatus = (status: CourseListStatus) => {
    setStatusFilter((current) => {
      const next = current.includes(status)
        ? current.filter((value) => value !== status)
        : [...current, status]

      return next.length > 0 ? next : current
    })
  }

  const resetFilters = () => {
    setSearchQuery('')
    setSortOption('popular')
    setLevelFilter('all')
    setDurationWindow('all')
    setStatusFilter(initialStatuses)
    onResetExternalFilters?.()
  }

  const visibleCourses = useMemo(() => {
    const normalizedQuery = deferredSearchQuery.trim().toLowerCase()

    const filtered = courses.filter((course) => {
      const matchesStatus = statusFilter.includes(course.status)
      const matchesLevel =
        levelFilter === 'all' ? true : course.level === levelFilter
      const matchesDuration =
        durationWindow === 'all'
          ? true
          : course.durationDays <= Number(durationWindow)
      const matchesSearch =
        normalizedQuery.length === 0
          ? true
          : [
              course.title,
              course.code,
              course.providerName,
              course.description,
              course.level,
              ...course.skills,
            ]
              .join(' ')
              .toLowerCase()
              .includes(normalizedQuery)

      return (
        matchesStatus && matchesLevel && matchesDuration && matchesSearch
      )
    })

    return [...filtered].sort((a, b) => {
      if (sortOption === 'popular') {
        if (b.enrolledCount !== a.enrolledCount) {
          return b.enrolledCount - a.enrolledCount
        }
        return b.rating - a.rating
      }
      if (sortOption === 'rating') {
        if (b.rating !== a.rating) return b.rating - a.rating
        return b.enrolledCount - a.enrolledCount
      }
      if (sortOption === 'duration') {
        if (a.durationDays !== b.durationDays) {
          return a.durationDays - b.durationDays
        }
        return b.rating - a.rating
      }
      if (sortOption === 'name-asc') {
        return a.title.localeCompare(b.title)
      }
      return b.title.localeCompare(a.title)
    })
  }, [
    courses,
    deferredSearchQuery,
    durationWindow,
    levelFilter,
    sortOption,
    statusFilter,
  ])

  return (
    <div className={cn('flex min-w-0 flex-col gap-5', className)}>
      <div className="border-b pb-3">
        <div className="flex min-h-10 flex-col justify-center gap-3 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
          <div className="flex min-w-0 items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5 text-sm font-medium text-foreground">
              <RiBookOpenLine className="size-4 shrink-0 text-primary" />
              <span className="truncate">{title}</span>
            </div>
            {onAddCourse ? (
              <Button
                type="button"
                size="sm"
                onClick={onAddCourse}
                className="size-8 shrink-0 gap-1.5 p-0 sm:w-auto sm:px-3 lg:hidden"
                aria-label={addLabel}
              >
                <RiAddLine className="size-3.5" />
                <span className="hidden sm:inline">{addLabel}</span>
              </Button>
            ) : null}
          </div>

          <div className="grid min-w-0 grid-cols-2 items-center gap-2 lg:flex lg:flex-wrap lg:justify-end">
            <div className="relative col-span-2 w-full lg:col-span-1 lg:w-[220px]">
              <RiSearchLine className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search courses..."
                className="h-9 rounded-md pl-8 text-sm text-foreground shadow-none lg:h-8 dark:placeholder:text-muted-foreground"
              />
            </div>

            <Select
              value={sortOption}
              onValueChange={(value) => {
                if (value) setSortOption(value as SortOption)
              }}
            >
              <SelectTrigger
                className="w-full lg:w-[164px]"
                aria-label="Sort courses"
              >
                <SelectValue>
                  {(value: string | null) =>
                    SORT_LABELS[(value as SortOption) ?? 'popular'] ??
                    SORT_LABELS.popular
                  }
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectLabel>Sort Courses</SelectLabel>
                  <SelectItem value="popular">Most Popular</SelectItem>
                  <SelectItem value="rating">Highest Rated</SelectItem>
                  <SelectItem value="duration">Shortest Duration</SelectItem>
                  <SelectItem value="name-asc">Name A-Z</SelectItem>
                  <SelectItem value="name-desc">Name Z-A</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>

            <Select
              value={levelFilter}
              onValueChange={(value) => {
                if (value) setLevelFilter(value as LevelFilter)
              }}
            >
              <SelectTrigger
                className="w-full lg:w-[140px]"
                aria-label="Filter by level"
              >
                <SelectValue>
                  {(value: string | null) =>
                    LEVEL_LABELS[(value as LevelFilter) ?? 'all'] ??
                    LEVEL_LABELS.all
                  }
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectLabel>Difficulty</SelectLabel>
                  <SelectItem value="all">All levels</SelectItem>
                  <SelectItem value="Beginner">Beginner</SelectItem>
                  <SelectItem value="Intermediate">Intermediate</SelectItem>
                  <SelectItem value="Advanced">Advanced</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>

            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="col-span-2 w-full gap-1.5 sm:col-span-1 lg:w-auto"
                  />
                }
              >
                <RiEqualizerLine className="size-3.5" />
                Filters
                {activeFilterCount > 0 ? (
                  <span className="rounded-sm bg-muted px-1.5 text-[10px] font-semibold text-foreground">
                    {activeFilterCount}
                  </span>
                ) : null}
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                {availableStatuses.length > 0 ? (
                  <>
                    <DropdownMenuGroup>
                      <DropdownMenuLabel>Status</DropdownMenuLabel>
                      {availableStatuses.map((option) => (
                        <DropdownMenuCheckboxItem
                          key={option}
                          checked={statusFilter.includes(option)}
                          onCheckedChange={() => toggleStatus(option)}
                        >
                          {option}
                        </DropdownMenuCheckboxItem>
                      ))}
                    </DropdownMenuGroup>
                    <DropdownMenuSeparator />
                  </>
                ) : null}
                <DropdownMenuGroup>
                  <DropdownMenuLabel>Duration</DropdownMenuLabel>
                  <DropdownMenuCheckboxItem
                    checked={durationWindow === '14'}
                    onCheckedChange={() =>
                      setDurationWindow((current) =>
                        current === '14' ? 'all' : '14',
                      )
                    }
                  >
                    Up to 14 days
                  </DropdownMenuCheckboxItem>
                  <DropdownMenuCheckboxItem
                    checked={durationWindow === '30'}
                    onCheckedChange={() =>
                      setDurationWindow((current) =>
                        current === '30' ? 'all' : '30',
                      )
                    }
                  >
                    Up to 30 days
                  </DropdownMenuCheckboxItem>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>

            {hasFiltersApplied ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-9 w-full gap-1.5 px-2.5 text-muted-foreground hover:bg-muted hover:text-foreground lg:h-8 lg:w-auto"
                onClick={resetFilters}
              >
                <RiRestartLine className="size-3.5" />
                Reset
              </Button>
            ) : null}

            {onAddCourse ? (
              <Button
                type="button"
                size="sm"
                onClick={onAddCourse}
                className="hidden h-8 gap-1.5 lg:inline-flex"
              >
                <RiAddLine className="size-3.5" />
                {addLabel}
              </Button>
            ) : null}
          </div>
        </div>
        {headerExtra ? (
          <div className="mt-3 border-t pt-3">{headerExtra}</div>
        ) : null}
      </div>

      <div className="flex-1">
        {visibleCourses.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {visibleCourses.map((course) => (
              <CourseCardLarge
                key={course.id}
                course={course}
                onSelectCourse={onSelectCourse}
                onUploadCover={onUploadCover}
              />
            ))}
          </div>
        ) : (
          <div className="flex min-h-48 w-full items-center justify-center rounded-xl border border-dashed border-border/60 bg-card">
            <div className="flex flex-col items-center gap-2 text-center">
              <p className="text-sm font-medium text-foreground">
                No courses match the current filters
              </p>
              <p className="text-sm text-muted-foreground">
                Adjust the filters or reset them to see the full course list.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className={cn('mt-2 h-8 gap-1.5', mutedControlClassName)}
                onClick={resetFilters}
              >
                <RiRestartLine className="size-3.5" />
                Reset filters
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
