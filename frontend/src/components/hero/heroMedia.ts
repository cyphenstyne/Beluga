import crowdLeftDesktop from '../../../../assets/desktop/Croud_left.webp'
import crowdRightDesktop from '../../../../assets/desktop/Croud_right.webp'
import interviewDesktop from '../../../../assets/desktop/Interview.webp'
import heroFigureDesktop from '../../../../assets/desktop/Main_figure.webp'
import crowdLeftMobile from '../../../../assets/mobile/Croud_left.webp'
import crowdRightMobile from '../../../../assets/mobile/Croud_right.webp'
import interviewMobile from '../../../../assets/mobile/Interview.webp'
import heroFigureMobile from '../../../../assets/mobile/Main_figure.webp'
import crowdLeftTablet from '../../../../assets/tablet/Croud_left.webp'
import crowdRightTablet from '../../../../assets/tablet/Croud_right.webp'
import interviewTablet from '../../../../assets/tablet/Interview.webp'
import heroFigureTablet from '../../../../assets/tablet/Main_figure.webp'
import crowdLeftUhd from '../../../../assets/uhd/Croud_left.webp'
import crowdRightUhd from '../../../../assets/uhd/Croud_right.webp'
import interviewUhd from '../../../../assets/uhd/Interview.webp'
import heroFigureUhd from '../../../../assets/uhd/Main_figure.webp'

export interface ResponsiveAssetSources {
  mobile: string
  tablet: string
  desktop: string
  uhd: string
}

export const HERO_MEDIA = {
  crowdLeft: {
    mobile: crowdLeftMobile,
    tablet: crowdLeftTablet,
    desktop: crowdLeftDesktop,
    uhd: crowdLeftUhd,
  },
  crowdRight: {
    mobile: crowdRightMobile,
    tablet: crowdRightTablet,
    desktop: crowdRightDesktop,
    uhd: crowdRightUhd,
  },
  heroFigure: {
    mobile: heroFigureMobile,
    tablet: heroFigureTablet,
    desktop: heroFigureDesktop,
    uhd: heroFigureUhd,
  },
  interview: {
    mobile: interviewMobile,
    tablet: interviewTablet,
    desktop: interviewDesktop,
    uhd: interviewUhd,
  },
} as const satisfies Record<string, ResponsiveAssetSources>
