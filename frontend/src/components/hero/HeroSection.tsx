import { useRef, useSyncExternalStore, type ComponentType } from 'react'
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionStyle,
} from 'framer-motion'
import {
  CrowdLeftSvg,
  CrowdRightSvg,
  HeroFigureSvg,
  InterviewSvg,
  StageAsset,
} from './HeroAssets'
import { HERO_MEDIA } from './heroMedia'

const ANIMATION_CONFIG = {
  scrollTrackHeightClass: 'h-[460vh]',
  scene1: {
    crowd: {
      scrollRange: [0, 0.38, 0.47, 0.6],
      desktopLeftX: ['0%', '-38%', '-38%', '-48%'],
      desktopRightX: ['0%', '38%', '38%', '48%'],
      mobileLeftX: ['0%', '-13%', '-13%', '-22%'],
      mobileRightX: ['0%', '13%', '13%', '22%'],
      opacity: [1, 0.45, 0.45, 0],
    },
    heroFigure: {
      motionScrollRange: [0.12, 0.38, 0.47, 0.62],
      y: ['28%', '0%', '0%', '-12%'],
      scale: [0.65, 0.75, 0.75, 0.68],
      opacityScrollRange: [0.12, 0.28, 0.47, 0.6],
      opacity: [0, 1, 1, 0],
    },
    headline: {
      opacityScrollRange: [0.18, 0.4, 0.47, 0.59],
      opacity: [0, 1, 1, 0],
      enterScrollRange: [0.18, 0.4],
      leftGlideX: [-28, 0],
      rightGlideX: [28, 0],
      exitScrollRange: [0.47, 0.59],
      exitY: [0, -24],
    },
  },
  scene2: {
    illustration: {
      scrollRange: [0.54, 0.74],
      opacityScrollRange: [0.54, 0.7],
      y: ['10%', '0%'],
      scale: [0.95, 1],
      opacity: [0, 1],
    },
    headline: {
      scrollRange: [0.64, 0.8],
      opacity: [0, 1],
      leftGlideX: [-24, 0],
      rightGlideX: [24, 0],
    },
  },
}

type HeroLayerKey = keyof typeof HERO_MEDIA

const HERO_LAYERS: Record<
  HeroLayerKey,
  {
    alt: string
    decorative?: boolean
    Fallback: ComponentType
  }
> = {
  heroFigure: {
    alt: 'Learner rising above the crowd',
    Fallback: HeroFigureSvg,
  },
  crowdLeft: {
    alt: '',
    decorative: true,
    Fallback: CrowdLeftSvg,
  },
  crowdRight: {
    alt: '',
    decorative: true,
    Fallback: CrowdRightSvg,
  },
  interview: {
    alt: 'Blue-suited candidate seated across a curved wooden desk facing six interviewers',
    Fallback: InterviewSvg,
  },
}

function HeroLayerAsset({ layer }: { layer: HeroLayerKey }) {
  const { alt, decorative, Fallback } = HERO_LAYERS[layer]
  return (
    <StageAsset
      sources={HERO_MEDIA[layer]}
      alt={alt}
      decorative={decorative}
      fallback={<Fallback />}
    />
  )
}

const MOBILE_MEDIA_QUERY = '(max-width: 767px)'

function subscribeToViewport(callback: () => void) {
  const mql = window.matchMedia(MOBILE_MEDIA_QUERY)
  mql.addEventListener('change', callback)
  return () => mql.removeEventListener('change', callback)
}

function getIsMobileSnapshot() {
  return window.matchMedia(MOBILE_MEDIA_QUERY).matches
}

function getIsMobileServerSnapshot() {
  return false
}

function Scene1HeadlineCopy({
  topStyle,
  bottomStyle,
}: {
  topStyle?: MotionStyle
  bottomStyle?: MotionStyle
}) {
  return (
    <h1 className="font-hero pointer-events-none absolute inset-y-0 left-1/2 z-40 w-screen max-w-7xl -translate-x-1/2 text-center text-3xl leading-[1.1] font-normal tracking-[-0.025em] text-[#1e1e24] select-none sm:text-4xl md:z-10 lg:text-5xl xl:text-[3.75rem]">
      <motion.span
        style={topStyle}
        className="absolute right-0 bottom-[81.5%] left-0 px-6 will-change-transform"
      >
        <span className="italic text-[#6387b5]">Skills</span> that make
      </motion.span>
      <motion.span
        style={bottomStyle}
        className="absolute top-[82%] right-0 left-0 px-6 will-change-transform"
      >
        you <span className="italic text-[#6387b5]">stand out!</span>
      </motion.span>
    </h1>
  )
}

function Scene2HeadlineCopy({
  leftStyle,
  rightStyle,
}: {
  leftStyle?: MotionStyle
  rightStyle?: MotionStyle
}) {
  return (
    <h2 className="pointer-events-none absolute inset-0 z-20">
      <motion.span
        style={leftStyle}
        className="font-hero absolute top-[14%] right-[61.5%] z-20 block text-right text-[clamp(1.35rem,6vw,2.5rem)] leading-[1.15] font-normal tracking-[-0.02em] whitespace-nowrap text-[#1e1e24] will-change-transform md:text-[clamp(2.25rem,3.8vw,3.6rem)] lg:top-[19%]"
      >
        <span className="italic text-[#6387b5]">Demanding</span>
        <br />
        <span className="italic text-[#6387b5]">skills</span> that
      </motion.span>
      <motion.span
        style={rightStyle}
        className="font-hero absolute top-[14%] left-[61.5%] z-20 block text-left text-[clamp(1.35rem,6vw,2.5rem)] leading-[1.15] font-normal tracking-[-0.02em] whitespace-nowrap text-[#1e1e24] will-change-transform md:text-[clamp(2.25rem,3.8vw,3.6rem)] lg:top-[19%]"
      >
        gets you
        <br />
        <span className="italic text-[#6387b5]">jobs.</span>
      </motion.span>
    </h2>
  )
}

/**
 * Scroll-driven two-scene hero showcase with reduced-motion fallback.
 */
export function HeroSection() {
  const containerRef = useRef<HTMLElement>(null)
  const shouldReduceMotion = useReducedMotion() ?? false
  const isMobile = useSyncExternalStore(
    subscribeToViewport,
    getIsMobileSnapshot,
    getIsMobileServerSnapshot,
  )

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end'],
  })

  const { scene1, scene2 } = ANIMATION_CONFIG

  const crowdLeftDesktopX = useTransform(
    scrollYProgress,
    scene1.crowd.scrollRange,
    scene1.crowd.desktopLeftX,
  )
  const crowdLeftMobileX = useTransform(
    scrollYProgress,
    scene1.crowd.scrollRange,
    scene1.crowd.mobileLeftX,
  )
  const crowdRightDesktopX = useTransform(
    scrollYProgress,
    scene1.crowd.scrollRange,
    scene1.crowd.desktopRightX,
  )
  const crowdRightMobileX = useTransform(
    scrollYProgress,
    scene1.crowd.scrollRange,
    scene1.crowd.mobileRightX,
  )
  const crowdOpacity = useTransform(
    scrollYProgress,
    scene1.crowd.scrollRange,
    scene1.crowd.opacity,
  )

  const figureY = useTransform(
    scrollYProgress,
    scene1.heroFigure.motionScrollRange,
    scene1.heroFigure.y,
  )
  const figureScale = useTransform(
    scrollYProgress,
    scene1.heroFigure.motionScrollRange,
    scene1.heroFigure.scale,
  )
  const figureOpacity = useTransform(
    scrollYProgress,
    scene1.heroFigure.opacityScrollRange,
    scene1.heroFigure.opacity,
  )

  const headline1Opacity = useTransform(
    scrollYProgress,
    scene1.headline.opacityScrollRange,
    scene1.headline.opacity,
  )
  const headline1ExitY = useTransform(
    scrollYProgress,
    scene1.headline.exitScrollRange,
    scene1.headline.exitY,
  )
  const headline1LeftX = useTransform(
    scrollYProgress,
    scene1.headline.enterScrollRange,
    scene1.headline.leftGlideX,
  )
  const headline1RightX = useTransform(
    scrollYProgress,
    scene1.headline.enterScrollRange,
    scene1.headline.rightGlideX,
  )

  const interviewY = useTransform(
    scrollYProgress,
    scene2.illustration.scrollRange,
    scene2.illustration.y,
  )
  const interviewScale = useTransform(
    scrollYProgress,
    scene2.illustration.scrollRange,
    scene2.illustration.scale,
  )
  const interviewOpacity = useTransform(
    scrollYProgress,
    scene2.illustration.opacityScrollRange,
    scene2.illustration.opacity,
  )

  const headline2Opacity = useTransform(
    scrollYProgress,
    scene2.headline.scrollRange,
    scene2.headline.opacity,
  )
  const headline2LeftX = useTransform(
    scrollYProgress,
    scene2.headline.scrollRange,
    scene2.headline.leftGlideX,
  )
  const headline2RightX = useTransform(
    scrollYProgress,
    scene2.headline.scrollRange,
    scene2.headline.rightGlideX,
  )

  if (shouldReduceMotion) {
    const staticLeftX = scene1.crowd[isMobile ? 'mobileLeftX' : 'desktopLeftX'][1]
    const staticRightX =
      scene1.crowd[isMobile ? 'mobileRightX' : 'desktopRightX'][1]

    return (
      <main className="w-full bg-[#d5d6da]">
        <section
          aria-label="Beluga hero"
          className="relative h-screen w-full overflow-hidden bg-[#d5d6da]"
        >
          <div className="pointer-events-none absolute top-1/2 left-1/2 aspect-[16/9] w-[177.78vh] -translate-x-1/2 -translate-y-1/2 select-none">
            <Scene1HeadlineCopy />
            <div
              style={{
                transform: `scale(${scene1.heroFigure.scale[1]})`,
              }}
              className="pointer-events-none absolute inset-0 z-15 origin-center select-none"
            >
              <HeroLayerAsset layer="heroFigure" />
            </div>
            <div
              aria-hidden="true"
              style={{
                transform: `translateX(${staticLeftX})`,
                opacity: scene1.crowd.opacity[1],
              }}
              className="pointer-events-none absolute inset-0 z-20 select-none"
            >
              <HeroLayerAsset layer="crowdLeft" />
            </div>
            <div
              aria-hidden="true"
              style={{
                transform: `translateX(${staticRightX})`,
                opacity: scene1.crowd.opacity[1],
              }}
              className="pointer-events-none absolute inset-0 z-30 select-none"
            >
              <HeroLayerAsset layer="crowdRight" />
            </div>
          </div>
        </section>

        <section
          aria-label="Beluga interview readiness"
          className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#d5d6da] px-1"
        >
          <div className="relative aspect-[16/9] w-[min(99vw,172vh)]">
            <Scene2HeadlineCopy />
            <div className="pointer-events-none absolute inset-0 z-10 select-none">
              <HeroLayerAsset layer="interview" />
            </div>
          </div>
        </section>
      </main>
    )
  }

  return (
    <main
      ref={containerRef}
      className={`relative w-full bg-[#d5d6da] ${ANIMATION_CONFIG.scrollTrackHeightClass}`}
    >
      <section
        aria-label="Beluga hero showcase"
        className="sticky top-0 h-screen w-full overflow-hidden bg-[#d5d6da]"
      >
        <div className="pointer-events-none absolute top-1/2 left-1/2 aspect-[16/9] w-[177.78vh] -translate-x-1/2 -translate-y-1/2 select-none">
          <Scene1HeadlineCopy
            topStyle={{
              x: headline1LeftX,
              y: headline1ExitY,
              opacity: headline1Opacity,
            }}
            bottomStyle={{
              x: headline1RightX,
              y: headline1ExitY,
              opacity: headline1Opacity,
            }}
          />

          <motion.div
            style={{
              y: figureY,
              scale: figureScale,
              opacity: figureOpacity,
            }}
            className="pointer-events-none absolute inset-0 z-15 origin-center will-change-transform select-none"
          >
            <HeroLayerAsset layer="heroFigure" />
          </motion.div>

          <motion.div
            style={{
              x: isMobile ? crowdLeftMobileX : crowdLeftDesktopX,
              opacity: crowdOpacity,
            }}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 will-change-transform select-none"
          >
            <HeroLayerAsset layer="crowdLeft" />
          </motion.div>

          <motion.div
            style={{
              x: isMobile ? crowdRightMobileX : crowdRightDesktopX,
              opacity: crowdOpacity,
            }}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-30 will-change-transform select-none"
          >
            <HeroLayerAsset layer="crowdRight" />
          </motion.div>
        </div>

        <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-1 select-none">
          <div className="relative aspect-[16/9] w-[min(99vw,172vh)]">
            <Scene2HeadlineCopy
              leftStyle={{
                x: headline2LeftX,
                opacity: headline2Opacity,
              }}
              rightStyle={{
                x: headline2RightX,
                opacity: headline2Opacity,
              }}
            />

            <motion.div
              style={{
                y: interviewY,
                scale: interviewScale,
                opacity: interviewOpacity,
              }}
              className="pointer-events-none absolute inset-0 z-10 origin-center will-change-transform select-none"
            >
              <HeroLayerAsset layer="interview" />
            </motion.div>
          </div>
        </div>
      </section>
    </main>
  )
}
