import { useState, type ReactNode } from 'react'
import type { ResponsiveAssetSources } from './heroMedia'

const STAGE_WIDTH = 2720
const STAGE_HEIGHT = 1530

const FALLBACK_WIDTH = 1920
const FALLBACK_HEIGHT = 1080

interface StageAssetProps {
  sources: ResponsiveAssetSources
  alt: string
  decorative?: boolean
  fallback: ReactNode
}

export function StageAsset({
  sources,
  alt,
  decorative = false,
  fallback,
}: StageAssetProps) {
  const [useFallback, setUseFallback] = useState(false)

  if (useFallback) {
    return (
      <div
        aria-hidden={decorative || undefined}
        role={decorative ? undefined : 'img'}
        aria-label={decorative ? undefined : alt}
        className="pointer-events-none h-full w-full select-none"
      >
        {fallback}
      </div>
    )
  }

  return (
    <picture className="pointer-events-none block h-full w-full select-none">
      <source media="(max-width: 639px)" srcSet={sources.mobile} type="image/webp" />
      <source media="(max-width: 1023px)" srcSet={sources.tablet} type="image/webp" />
      <source media="(max-width: 1920px)" srcSet={sources.desktop} type="image/webp" />
      <img
        src={sources.uhd}
        alt={decorative ? '' : alt}
        aria-hidden={decorative || undefined}
        width={STAGE_WIDTH}
        height={STAGE_HEIGHT}
        loading="eager"
        decoding="async"
        draggable={false}
        onError={() => setUseFallback(true)}
        className="pointer-events-none h-full w-full object-contain object-bottom select-none"
      />
    </picture>
  )
}

interface PersonShapeProps {
  cx: number
  topY: number
  scale?: number
  headFill: string
  torsoFill: string
  shoulderWidth?: number
}

function MonochromePerson({
  cx,
  topY,
  scale = 1,
  headFill,
  torsoFill,
  shoulderWidth = 176,
}: PersonShapeProps) {
  const headRadius = 46 * scale
  const headCy = topY + headRadius
  const shoulderY = headCy + headRadius + 16 * scale
  const halfShoulder = (shoulderWidth * scale) / 2
  const bottomY = FALLBACK_HEIGHT

  return (
    <g>
      <circle cx={cx} cy={headCy} r={headRadius} fill={headFill} />
      <path
        d={`M ${cx - halfShoulder} ${bottomY} L ${cx - halfShoulder * 0.92} ${shoulderY + 54 * scale} Q ${cx - halfShoulder * 0.85} ${shoulderY} ${cx} ${shoulderY} Q ${cx + halfShoulder * 0.85} ${shoulderY} ${cx + halfShoulder * 0.92} ${shoulderY + 54 * scale} L ${cx + halfShoulder} ${bottomY} Z`}
        fill={torsoFill}
      />
    </g>
  )
}

export function CrowdLeftSvg() {
  return (
    <svg
      viewBox={`0 0 ${FALLBACK_WIDTH} ${FALLBACK_HEIGHT}`}
      width={STAGE_WIDTH}
      height={STAGE_HEIGHT}
      className="h-full w-full"
      fill="none"
    >
      {/* Back row extending past center to form the upper/rear half of the stepped seam */}
      <MonochromePerson cx={140} topY={450} scale={0.95} headFill="#a1a1aa" torsoFill="#a1a1aa" />
      <MonochromePerson cx={340} topY={420} scale={0.98} headFill="#8d8d96" torsoFill="#8d8d96" />
      <MonochromePerson cx={545} topY={435} scale={0.96} headFill="#a1a1aa" torsoFill="#9ca3af" />
      <MonochromePerson cx={745} topY={410} scale={1.0} headFill="#8d8d96" torsoFill="#8d8d96" />
      <MonochromePerson cx={945} topY={395} scale={1.02} headFill="#71717a" torsoFill="#71717a" />
      <MonochromePerson cx={1065} topY={430} scale={0.95} headFill="#8d8d96" torsoFill="#8d8d96" />

      {/* Mid/front row on the left */}
      <MonochromePerson cx={85} topY={545} scale={1.08} headFill="#52525b" torsoFill="#52525b" />
      <MonochromePerson cx={265} topY={525} scale={1.1} headFill="#3f3f46" torsoFill="#3f3f46" />
      <MonochromePerson cx={460} topY={535} scale={1.08} headFill="#52525b" torsoFill="#52525b" />
      <MonochromePerson cx={660} topY={520} scale={1.12} headFill="#3f3f46" torsoFill="#3f3f46" />
      <MonochromePerson cx={830} topY={545} scale={1.06} headFill="#52525b" torsoFill="#52525b" />
    </svg>
  )
}

export function CrowdRightSvg() {
  return (
    <svg
      viewBox={`0 0 ${FALLBACK_WIDTH} ${FALLBACK_HEIGHT}`}
      width={STAGE_WIDTH}
      height={STAGE_HEIGHT}
      className="h-full w-full"
      fill="none"
    >
      {/* Back row on the right */}
      <MonochromePerson cx={1210} topY={425} scale={0.97} headFill="#9ca3af" torsoFill="#9ca3af" />
      <MonochromePerson cx={1405} topY={410} scale={1.0} headFill="#8d8d96" torsoFill="#8d8d96" />
      <MonochromePerson cx={1605} topY={435} scale={0.96} headFill="#a1a1aa" torsoFill="#a1a1aa" />
      <MonochromePerson cx={1795} topY={450} scale={0.94} headFill="#8d8d96" torsoFill="#8d8d96" />

      {/* Protruding front-row segment stepping left across the central seam */}
      <MonochromePerson cx={895} topY={550} scale={1.08} headFill="#3f3f46" torsoFill="#3f3f46" />
      <MonochromePerson cx={1055} topY={520} scale={1.12} headFill="#27272a" torsoFill="#27272a" />
      <MonochromePerson cx={1265} topY={530} scale={1.1} headFill="#3f3f46" torsoFill="#3f3f46" />
      <MonochromePerson cx={1470} topY={525} scale={1.1} headFill="#52525b" torsoFill="#52525b" />
      <MonochromePerson cx={1675} topY={540} scale={1.08} headFill="#3f3f46" torsoFill="#3f3f46" />
      <MonochromePerson cx={1850} topY={555} scale={1.06} headFill="#52525b" torsoFill="#52525b" />
    </svg>
  )
}

export function HeroFigureSvg() {
  return (
    <svg
      viewBox={`0 0 ${FALLBACK_WIDTH} ${FALLBACK_HEIGHT}`}
      width={STAGE_WIDTH}
      height={STAGE_HEIGHT}
      className="h-full w-full"
      fill="none"
    >
      {/* Subtle aura behind the central learner */}
      <ellipse cx={960} cy={620} rx={210} ry={340} fill="#ffffff" fillOpacity={0.28} />

      {/* Hair & head */}
      <circle cx={960} cy={355} r={66} fill="#1e293b" />
      <circle cx={960} cy={368} r={56} fill="#f1c29b" />
      <path
        d="M 904 358 Q 912 308 962 308 Q 1012 308 1016 356 Q 992 332 960 335 Q 928 332 904 358 Z"
        fill="#1e293b"
      />

      {/* Neck & inner warm amber top */}
      <rect x={940} y={418} width={40} height={46} rx={18} fill="#e5b087" />
      <path
        d="M 885 1080 L 892 480 Q 900 448 960 448 Q 1020 448 1028 480 L 1035 1080 Z"
        fill="#f59e0b"
      />

      {/* Cobalt blazer lapels */}
      <path
        d="M 806 1080 L 826 530 Q 838 456 924 448 L 952 670 L 952 1080 Z"
        fill="#2563eb"
      />
      <path
        d="M 1114 1080 L 1094 530 Q 1082 456 996 448 L 968 670 L 968 1080 Z"
        fill="#1d4ed8"
      />

      {/* Left & right blazer lapels detail */}
      <path d="M 924 448 L 954 575 L 908 560 Z" fill="#1e40af" />
      <path d="M 996 448 L 966 575 L 1012 560 Z" fill="#1e3a8a" />

      {/* Crisp notebook/tablet held in hand */}
      <rect
        x={900}
        y={640}
        width={120}
        height={152}
        rx={12}
        fill="#f8fafc"
        stroke="#0f172a"
        strokeOpacity={0.12}
        strokeWidth={3}
      />
      <rect x={920} y={672} width={80} height={8} rx={4} fill="#38bdf8" />
      <rect x={920} y={694} width={64} height={6} rx={3} fill="#94a3b8" />
      <rect x={920} y={712} width={72} height={6} rx={3} fill="#94a3b8" />
    </svg>
  )
}

interface InterviewerProps {
  cx: number
  cy: number
  jacketColor: string
  hairColor: string
  skinColor: string
}

function InterviewerSeat({
  cx,
  cy,
  jacketColor,
  hairColor,
  skinColor,
}: InterviewerProps) {
  return (
    <g>
      <circle cx={cx} cy={cy - 105} r={42} fill={hairColor} />
      <circle cx={cx} cy={cy - 92} r={34} fill={skinColor} />
      <path
        d={`M ${cx - 88} ${cy + 145} L ${cx - 76} ${cy - 22} Q ${cx} ${cy - 54} ${cx + 76} ${cy - 22} L ${cx + 88} ${cy + 145} Z`}
        fill={jacketColor}
      />
      <rect
        x={cx - 64}
        y={cy + 36}
        width={128}
        height={138}
        rx={22}
        fill="#b8aea4"
        stroke="#27272a"
        strokeWidth={3}
      />
    </g>
  )
}

export function InterviewSvg() {
  return (
    <svg
      viewBox={`0 0 ${FALLBACK_WIDTH} ${FALLBACK_HEIGHT}`}
      width={STAGE_WIDTH}
      height={STAGE_HEIGHT}
      className="h-full w-full"
      fill="none"
    >
      {/* Candidate chair & blue-suited candidate centered across the desk */}
      <rect x={852} y={288} width={216} height={240} rx={28} fill="#d6cdc4" stroke="#27272a" strokeWidth={3} />
      <circle cx={960} cy={196} r={54} fill="#1e293b" />
      <circle cx={960} cy={208} r={46} fill="#f1c29b" />
      <path d="M 858 550 L 874 310 Q 960 278 1046 310 L 1062 550 Z" fill="#1e40af" />
      <path d="M 944 294 L 976 294 L 966 430 L 954 430 Z" fill="#b91c1c" />

      {/* Curved wooden conference desk */}
      <path
        d="M 110 740 Q 960 950 1810 740 L 1885 835 Q 960 1110 35 835 Z"
        fill="#c89b6b"
        stroke="#27272a"
        strokeWidth={4}
      />
      <path
        d="M 35 835 Q 960 1110 1885 835 L 1885 1080 L 35 1080 Z"
        fill="#a47546"
        stroke="#27272a"
        strokeWidth={4}
      />

      {/* Six colourful interviewers facing the candidate along the rear arc */}
      <InterviewerSeat cx={175} cy={725} jacketColor="#6b3fa0" hairColor="#18181b" skinColor="#7c4a2d" />
      <InterviewerSeat cx={430} cy={805} jacketColor="#d9a03b" hairColor="#6b4423" skinColor="#f1c29b" />
      <InterviewerSeat cx={770} cy={865} jacketColor="#b45a40" hairColor="#4a3728" skinColor="#e5b087" />
      <InterviewerSeat cx={1150} cy={865} jacketColor="#425e7d" hairColor="#18181b" skinColor="#f1c29b" />
      <InterviewerSeat cx={1490} cy={805} jacketColor="#2f7058" hairColor="#271c15" skinColor="#8d5534" />
      <InterviewerSeat cx={1755} cy={725} jacketColor="#8f3b49" hairColor="#5c4738" skinColor="#f1c29b" />
    </svg>
  )
}
