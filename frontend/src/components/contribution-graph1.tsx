"use client";

import { useMemo, useState } from "react";
import { RiArrowRightLine } from "@remixicon/react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

export interface ContributionActivityEntry {
  date: string; // YYYY-MM-DD
  minutes?: number;
  lessonsCompleted?: number;
  activities?: number;
}

interface ContributionGraph1Props {
  heading: string;
  description: string;
  primaryLabel: string;
  primaryHref: string;
  year: number;
  /** Day of the year for today (0 = 1 January); later days are still to come. */
  todayIndex: number;
  /** Real study & activity entries keyed by YYYY-MM-DD date. */
  activity: ReadonlyArray<ContributionActivityEntry>;
  showHeader?: boolean;
  className?: string;
}

type Props = Partial<ContributionGraph1Props>;

const getDefaultYearAndTodayIndex = () => {
  const now = new Date();
  const year = now.getUTCFullYear();
  const todayUtc = Date.UTC(year, now.getUTCMonth(), now.getUTCDate());
  const startUtc = Date.UTC(year, 0, 1);
  const todayIndex = Math.max(0, Math.round((todayUtc - startUtc) / 86400000));
  return { year, todayIndex };
};

const { year: CURRENT_YEAR, todayIndex: CURRENT_TODAY_INDEX } =
  getDefaultYearAndTodayIndex();

const defaultProps: ContributionGraph1Props = {
  heading: "Daily consistency. A whole year of progress.",
  description:
    "Track your study sessions, completed lessons, and learning milestones across the year.",
  primaryLabel: "Explore courses",
  primaryHref: "/student/courses",
  year: CURRENT_YEAR,
  todayIndex: CURRENT_TODAY_INDEX,
  activity: [],
};

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const MONTHS_LONG = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
const ROW_LABELS = ["", "Mon", "", "Wed", "", "Fri", ""];

const LEVELS = [
  "bg-muted/70 dark:bg-muted/50",
  "bg-primary/25 dark:bg-primary/30",
  "bg-primary/50 dark:bg-primary/55",
  "bg-primary/75 dark:bg-primary/80",
  "bg-primary",
];

const CELL = 11;
const MONTH_ROW = 18;

const dateOf = (year: number, d: number) => {
  const date = new Date(Date.UTC(year, 0, 1 + d));
  return {
    weekday: date.getUTCDay(),
    month: date.getUTCMonth(),
    day: date.getUTCDate(),
    year: date.getUTCFullYear(),
  };
};

const formatIsoDate = (year: number, d: number) => {
  const { month, day } = dateOf(year, d);
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
};

const daysInYear = (year: number) =>
  (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0 ? 366 : 365;

const levelFor = (minutes: number, activities: number) => {
  const effectiveMinutes = minutes > 0 ? minutes : activities * 25;
  if (effectiveMinutes <= 0) return 0;
  if (effectiveMinutes < 35) return 1;
  if (effectiveMinutes < 60) return 2;
  if (effectiveMinutes < 80) return 3;
  return 4;
};

const ease = [0.22, 1, 0.36, 1] as const;

const ContributionGraph1 = (props: Props) => {
  const {
    heading,
    description,
    primaryLabel,
    primaryHref,
    year,
    todayIndex,
    activity,
    showHeader = true,
    className,
  } = { ...defaultProps, ...props };
  const reduce = useReducedMotion();
  const [hovered, setHovered] = useState<number | null>(null);

  const days = daysInYear(year);
  const offset = dateOf(year, 0).weekday;
  const weeks = Math.ceil((offset + days) / 7);

  const dailyActivity = useMemo(() => {
    const byDate = new Map<
      string,
      { minutes: number; lessonsCompleted: number; activities: number }
    >();

    for (const item of activity) {
      const prev = byDate.get(item.date) ?? {
        minutes: 0,
        lessonsCompleted: 0,
        activities: 0,
      };
      byDate.set(item.date, {
        minutes: prev.minutes + (item.minutes ?? 0),
        lessonsCompleted: prev.lessonsCompleted + (item.lessonsCompleted ?? 0),
        activities: prev.activities + (item.activities ?? 0),
      });
    }

    return Array.from({ length: days }, (_, d) => {
      const iso = formatIsoDate(year, d);
      return (
        byDate.get(iso) ?? {
          minutes: 0,
          lessonsCompleted: 0,
          activities: 0,
        }
      );
    });
  }, [activity, days, year]);

  const activeDaysCount = dailyActivity.filter(
    (entry, d) =>
      d <= todayIndex && (entry.minutes > 0 || entry.activities > 0),
  ).length;
  const monthStarts = useMemo(
    () =>
      MONTHS.map((_, m) => {
        const first = Math.round(
          (Date.UTC(year, m, 1) - Date.UTC(year, 0, 1)) / 86400000,
        );
        return Math.floor((offset + first) / 7);
      }),
    [year, offset],
  );

  const label = (d: number) => {
    const { weekday, month, day } = dateOf(year, d);
    const date = `${WEEKDAYS[weekday]} ${day} ${MONTHS_LONG[month]}`;
    if (d > todayIndex) return `Upcoming day: ${date}`;
    const entry = dailyActivity[d];
    if (entry.minutes === 0 && entry.activities === 0) {
      return `No study activity on ${date}`;
    }
    const parts: string[] = [];
    if (entry.minutes > 0) {
      parts.push(`${entry.minutes} min studied`);
    }
    if (entry.lessonsCompleted > 0) {
      parts.push(
        `${entry.lessonsCompleted} lesson${entry.lessonsCompleted === 1 ? "" : "s"}`,
      );
    }
    if (entry.activities > 0 && entry.minutes === 0) {
      parts.push(
        `${entry.activities} activit${entry.activities === 1 ? "y" : "ies"}`,
      );
    }
    return `${parts.join(" · ")} on ${date}`;
  };

  const hWeek = hovered === null ? 0 : Math.floor((offset + hovered) / 7);
  const hRow = hovered === null ? 0 : (offset + hovered) % 7;
  const alignLeft = hWeek < 6;
  const alignRight = hWeek > weeks - 7;
  const below = hRow < 2;

  const graphNode = (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, delay: showHeader ? 0.15 : 0, ease }}
      className="flex flex-col gap-2"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <p className="text-base text-foreground">
                {activeDaysCount} active study{" "}
                {activeDaysCount === 1 ? "day" : "days"} in {year}
              </p>
              <p className="text-xs text-muted-foreground tabular-nums">
                Day {todayIndex + 1} of {days}
              </p>
            </div>

            <div className="rounded-md border bg-background">
              <div className="px-3 pt-3 pb-2 sm:px-4 sm:pt-4">
                <div className="flex w-full items-stretch gap-1.5 sm:gap-2">
                  <div
                    aria-hidden="true"
                    className="grid shrink-0 grid-rows-7 gap-[2px] text-[10px] text-muted-foreground sm:gap-[3px] sm:text-xs"
                    style={{ paddingTop: MONTH_ROW }}
                  >
                    {ROW_LABELS.map((l, i) => (
                      <span
                        key={i}
                        className="flex items-center leading-none"
                      >
                        {l}
                      </span>
                    ))}
                  </div>

                  <div className="relative min-w-0 flex-1">
                    <div
                      aria-hidden="true"
                      className="relative text-[10px] text-muted-foreground sm:text-xs"
                      style={{ height: MONTH_ROW }}
                    >
                      {monthStarts.map((w, m) =>
                        w < weeks - 2 ? (
                          <span
                            key={m}
                            className="absolute top-0 leading-none"
                            style={{ left: `${(w / weeks) * 100}%` }}
                          >
                            {MONTHS[m]}
                          </span>
                        ) : null,
                      )}
                    </div>

                    <div
                      role="group"
                      aria-label={`${activeDaysCount} active study days in ${year}`}
                      className="relative grid w-full gap-[2px] sm:gap-[3px]"
                      style={{
                        gridTemplateColumns: `repeat(${weeks}, minmax(0, 1fr))`,
                      }}
                      onMouseLeave={() => setHovered(null)}
                    >
                      {Array.from({ length: weeks }, (_, w) => (
                        <motion.div
                          key={w}
                          initial={reduce ? false : { opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            duration: 0.4,
                            delay: reduce ? 0 : 0.25 + w * 0.012,
                            ease,
                          }}
                          className="grid grid-rows-7 gap-[2px] sm:gap-[3px]"
                        >
                          {Array.from({ length: 7 }, (_, r) => {
                            const d = w * 7 + r - offset;
                            if (d < 0 || d >= days) {
                              return (
                                <span
                                  key={r}
                                  className="aspect-square w-full"
                                />
                              );
                            }
                            const future = d > todayIndex;
                            const entry = dailyActivity[d];
                            const level = future
                              ? 0
                              : levelFor(entry.minutes, entry.activities);
                            return (
                              <span
                                key={r}
                                role="img"
                                aria-label={label(d)}
                                data-day={d}
                                data-date={formatIsoDate(year, d)}
                                data-level={level}
                                data-today={d === todayIndex || undefined}
                                onMouseEnter={() => setHovered(d)}
                                className={cn(
                                  "aspect-square w-full rounded-[2px] outline outline-1 -outline-offset-1 outline-black/5 dark:outline-white/5",
                                  LEVELS[level],
                                  future && "opacity-60",
                                  hovered === d &&
                                    "outline-foreground/50 dark:outline-foreground/60",
                                )}
                              />
                            );
                          })}
                        </motion.div>
                      ))}

                      {hovered !== null && (
                        <div
                          role="tooltip"
                          className="pointer-events-none absolute z-10 rounded-md bg-foreground px-2 py-1 text-xs whitespace-nowrap text-background"
                          style={{
                            left: alignLeft
                              ? `${(hWeek / weeks) * 100}%`
                              : alignRight
                                ? `${((hWeek + 1) / weeks) * 100}%`
                                : `${((hWeek + 0.5) / weeks) * 100}%`,
                            top: below
                              ? `${((hRow + 1) / 7) * 100}%`
                              : `${(hRow / 7) * 100}%`,
                            marginTop: below ? 4 : -4,
                            transform: `translate(${
                              alignLeft ? "0" : alignRight ? "-100%" : "-50%"
                            }, ${below ? "0" : "-100%"})`,
                          }}
                        >
                          {label(hovered)}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 px-4 pb-4 md:px-5">
                <p className="hidden text-xs text-muted-foreground sm:block">
                  Shading reflects daily study minutes and learning activity.
                </p>
                <div
                  aria-hidden="true"
                  className="ml-auto flex items-center gap-[3px] text-xs text-muted-foreground"
                >
                  <span className="mr-1">Less</span>
                  {LEVELS.map((l) => (
                    <span
                      key={l}
                      className={cn(
                        "rounded-[2px] outline outline-1 -outline-offset-1 outline-black/5 dark:outline-white/5",
                        l,
                      )}
                      style={{ width: CELL, height: CELL }}
                    />
                  ))}
                  <span className="ml-1">More</span>
                </div>
              </div>
            </div>
    </motion.div>
  );

  if (!showHeader) {
    return <div className={cn("w-full", className)}>{graphNode}</div>;
  }

  return (
    <section className={cn("py-16 md:py-24", className)}>
      <div className="container mx-auto">
        <div className="mx-auto flex max-w-4xl flex-col gap-10 md:gap-12">
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease }}
            className="flex flex-col items-center gap-5 text-center"
          >
            <h2 className="max-w-2xl text-3xl font-semibold tracking-tight text-balance text-foreground md:text-4xl">
              {heading}
            </h2>
            <p className="max-w-xl text-base text-muted-foreground md:text-lg">
              {description}
            </p>
            <a
              href={primaryHref}
              className="inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-foreground underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
            >
              {primaryLabel}
              <RiArrowRightLine className="size-4" />
            </a>
          </motion.div>
          {graphNode}
        </div>
      </div>
    </section>
  );
};

export { ContributionGraph1 };
