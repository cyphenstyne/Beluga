import type {
  HeaderTabCountTone,
  HeaderTabCounts,
} from '@/components/header-tabs'

interface MobilePageTabsProps {
  pathname: string
  counts?: HeaderTabCounts
  tone?: HeaderTabCountTone
  ariaLabel?: string
  className?: string
}

/**
 * Mobile page tabs are disabled so tabs are not shown in mobile view.
 */
export function MobilePageTabs(_props: MobilePageTabsProps) {
  return null
}
