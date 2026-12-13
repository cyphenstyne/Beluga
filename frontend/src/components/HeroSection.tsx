import { useEffect, useRef, type ReactNode, type RefObject } from 'react'

interface HighlightedWordProps {
  children: ReactNode
  pathD: string
  viewBoxWidth: number
  /** Optional ref for direct DOM scroll-driven stroke animation (avoids React re-renders). */
  pathRef?: RefObject<SVGPathElement | null>
}

interface SlideTiming {
  enterRange: [number, number] | null
  exitRange: [number, number] | null
  strokeRange?: [number, number]
}

const SLIDE_HEADING_CLASS =
  'col-start-1 row-start-1 text-[clamp(2.15rem,5.8vw,5.25rem)] leading-[1.15] font-medium tracking-[-0.025em] text-[#E6E5DA] will-change-[transform,opacity]'

const SLIDE_TIMINGS: readonly SlideTiming[] = [
  { enterRange: null, exitRange: [0.04, 0.34] },
  { enterRange: [0.2, 0.48], exitRange: [0.54, 0.82], strokeRange: [0.28, 0.5] },
  { enterRange: [0.68, 0.96], exitRange: null, strokeRange: [0.74, 0.96] },
]

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value))
}

function easeInOutSine(t: number): number {
  return -(Math.cos(Math.PI * t) - 1) / 2
}

function rangeProgress(p: number, [start, end]: [number, number]): number {
  return easeInOutSine(clamp01((p - start) / (end - start)))
}

function computeSlideTransform(p: number, timing: SlideTiming) {
  const enterT = timing.enterRange ? rangeProgress(p, timing.enterRange) : 1
  const exitT = timing.exitRange ? rangeProgress(p, timing.exitRange) : 0

  return {
    opacity: enterT * (1 - exitT),
    translateY: (1 - enterT) * 42 - exitT * 42,
    scale: 0.965 + enterT * 0.035 - exitT * 0.035,
  }
}

/**
 * Editorial italic highlight in #5B83AB with a curved SVG underline stroke.
 */
function HighlightedWord({
  children,
  pathD,
  viewBoxWidth,
  pathRef,
}: HighlightedWordProps) {
  const isScrollDriven = pathRef !== undefined

  return (
    <span className="font-highlight relative inline-block font-normal italic text-[#5B83AB]">
      {children}
      <svg
        aria-hidden="true"
        viewBox={`0 0 ${viewBoxWidth} 12`}
        preserveAspectRatio="none"
        className="pointer-events-none absolute -bottom-1 left-0 h-2.5 w-full text-[#5B83AB]/75"
        fill="none"
      >
        <path
          ref={pathRef}
          d={pathD}
          pathLength={1}
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          className={isScrollDriven ? undefined : 'animate-beluga-stroke'}
          style={
            isScrollDriven
              ? {
                  strokeDasharray: 1,
                  strokeDashoffset: 1,
                }
              : undefined
          }
        />
      </svg>
    </span>
  )
}

/**
 * Full-bleed sticky scroll-transition hero section for www.beluga.app.
 * Updates compositor-only transform/opacity properties via refs for 60/120fps scroll smoothness.
 */
export function HeroSection() {
  const containerRef = useRef<HTMLDivElement>(null)
  const firstRef = useRef<HTMLHeadingElement>(null)
  const secondRef = useRef<HTMLHeadingElement>(null)
  const thirdRef = useRef<HTMLHeadingElement>(null)
  const demandingPathRef = useRef<SVGPathElement>(null)
  const skillsPathRef = useRef<SVGPathElement>(null)
  const landPathRef = useRef<SVGPathElement>(null)
  const jobPathRef = useRef<SVGPathElement>(null)

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches

    let current = 0
    let target = 0
    let rafId: number | null = null
    let lastTime = 0

    const slideRefs = [firstRef, secondRef, thirdRef]
    const slidePathGroups = [
      [],
      [demandingPathRef, skillsPathRef],
      [landPathRef, jobPathRef],
    ]

    const applyProgress = (p: number) => {
      const states = SLIDE_TIMINGS.map((timing) => computeSlideTransform(p, timing))

      let activeIndex = 0
      for (let i = 1; i < states.length; i += 1) {
        if (states[i].opacity > states[activeIndex].opacity) {
          activeIndex = i
        }
      }

      slideRefs.forEach((ref, index) => {
        const el = ref.current
        if (!el) return
        const { opacity, translateY, scale } = states[index]
        const isActive = index === activeIndex

        el.style.opacity = opacity.toFixed(4)
        el.style.transform = `translate3d(0, ${translateY.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`
        el.style.pointerEvents = isActive ? 'auto' : 'none'
        el.setAttribute('aria-hidden', isActive ? 'false' : 'true')

        const strokeRange = SLIDE_TIMINGS[index].strokeRange
        if (strokeRange) {
          const dashOffset = (1 - rangeProgress(p, strokeRange)).toFixed(4)
          slidePathGroups[index].forEach((pathRef) => {
            if (pathRef.current) {
              pathRef.current.style.strokeDashoffset = dashOffset
            }
          })
        }
      })
    }

    const computeTarget = () => {
      const container = containerRef.current
      if (!container) return 0
      const rect = container.getBoundingClientRect()
      const scrollableDistance = container.offsetHeight - window.innerHeight
      if (scrollableDistance <= 0) return 0
      return clamp01(-rect.top / scrollableDistance)
    }

    const tick = (now: number) => {
      const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 1 / 60
      lastTime = now

      const delta = target - current
      if (prefersReducedMotion || Math.abs(delta) < 0.00025) {
        current = target
        applyProgress(current)
        rafId = null
        lastTime = 0
        return
      }

      const smoothing = 1 - Math.exp(-9.5 * dt)
      current += delta * smoothing
      applyProgress(current)
      rafId = window.requestAnimationFrame(tick)
    }

    const handleScrollOrResize = () => {
      target = computeTarget()
      if (rafId === null) {
        lastTime = 0
        rafId = window.requestAnimationFrame(tick)
      }
    }

    current = computeTarget()
    target = current
    applyProgress(current)

    window.addEventListener('scroll', handleScrollOrResize, { passive: true })
    window.addEventListener('resize', handleScrollOrResize, { passive: true })

    return () => {
      window.removeEventListener('scroll', handleScrollOrResize)
      window.removeEventListener('resize', handleScrollOrResize)
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId)
      }
    }
  }, [])

  return (
    <div ref={containerRef} className="relative h-[400vh] w-full bg-[#A4BAD0]">
      <main className="sticky top-0 flex h-screen w-full flex-col items-center justify-center overflow-hidden bg-[#A4BAD0] px-6 py-12 text-[#E6E5DA] selection:bg-[#5B83AB] selection:text-[#E6E5DA]">
        {/* Centered stacked statements smoothly scrubbed by scroll */}
        <section className="relative z-10 grid w-full max-w-5xl place-items-center text-center">
          {/* Statement 1 */}
          <h1 ref={firstRef} className={SLIDE_HEADING_CLASS}>
            <span className="animate-beluga-reveal block">
              <HighlightedWord
                viewBoxWidth={180}
                pathD="M2 8.5C46 2.5 130 2 178 7.5"
              >
                Courses
              </HighlightedWord>{' '}
              direct from the
            </span>

            <span className="animate-beluga-reveal-delayed mt-1 block">
              <HighlightedWord
                viewBoxWidth={280}
                pathD="M2 7.5C75 11 195 2.5 278 6.5"
              >
                industry experts.
              </HighlightedWord>
            </span>
          </h1>

          {/* Statement 2 */}
          <h2
            ref={secondRef}
            aria-hidden="true"
            className={`${SLIDE_HEADING_CLASS} pointer-events-none opacity-0`}
          >
            <span className="block">
              For the most{' '}
              <HighlightedWord
                viewBoxWidth={210}
                pathD="M2 8C55 2 145 2.5 208 7.5"
                pathRef={demandingPathRef}
              >
                demanding
              </HighlightedWord>
            </span>

            <span className="mt-1 block">
              <HighlightedWord
                viewBoxWidth={140}
                pathD="M2 7.5C38 11 98 2.5 138 6.5"
                pathRef={skillsPathRef}
              >
                skills.
              </HighlightedWord>
            </span>
          </h2>

          {/* Statement 3 */}
          <h2
            ref={thirdRef}
            aria-hidden="true"
            className={`${SLIDE_HEADING_CLASS} pointer-events-none opacity-0`}
          >
            <span className="block">
              That helps you{' '}
              <HighlightedWord
                viewBoxWidth={120}
                pathD="M2 8.5C32 2.5 88 2.5 118 7.5"
                pathRef={landPathRef}
              >
                land
              </HighlightedWord>
            </span>

            <span className="mt-1 block">
              a{' '}
              <HighlightedWord
                viewBoxWidth={95}
                pathD="M2 7.5C26 11 68 2.5 93 6.5"
                pathRef={jobPathRef}
              >
                j*b.
              </HighlightedWord>
            </span>
          </h2>
        </section>
      </main>
    </div>
  )
}
