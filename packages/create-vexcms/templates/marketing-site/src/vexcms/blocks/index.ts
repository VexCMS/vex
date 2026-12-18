import type { BlockComponents } from "@vexcms/react"

import type { FooterBlock, HeaderBlock as HeaderBlockType, PageBlock } from "~/vex.types"

import CodeShowcaseBlock from "./CodeShowcase"
import {
  BLOCK_SLUG_CODE_SHOWCASE,
  BLOCK_SLUG_CTA,
  BLOCK_SLUG_FAQ,
  BLOCK_SLUG_FEATURES,
  BLOCK_SLUG_FOOTER,
  BLOCK_SLUG_HEADER,
  BLOCK_SLUG_HERO,
  BLOCK_SLUG_HOW_IT_WORKS,
  BLOCK_SLUG_ROADMAP,
  BLOCK_SLUG_SPLIT,
  BLOCK_SLUG_STATS,
} from "./constants"
import CTABlock from "./CTA"
import FAQBlock from "./FAQ"
import FeaturesBlock from "./Features"
import FooterBlockComponent from "./Footer"
import HeaderBlockComponent from "./Header"
import HeroBlock from "./Hero"
import HowItWorksBlock from "./HowItWorks"
import RoadmapBlock from "./Roadmap"
import SplitBlock from "./Split"
import StatsBlock from "./Stats"

/**
 * Block component map for `RenderBlocks` (Contract 1). Keyed by every block
 * union this registry serves — page blocks plus the single-variant header
 * and footer content arrays — so each component's `BlockComponentProps<XBlock>`
 * is narrowed and checked against its slug.
 */
export type AnyBlock = PageBlock | HeaderBlockType | FooterBlock

export const blockComponents: BlockComponents<AnyBlock> = {
  [BLOCK_SLUG_CODE_SHOWCASE]: CodeShowcaseBlock,
  [BLOCK_SLUG_CTA]: CTABlock,
  [BLOCK_SLUG_FAQ]: FAQBlock,
  [BLOCK_SLUG_FEATURES]: FeaturesBlock,
  [BLOCK_SLUG_FOOTER]: FooterBlockComponent,
  [BLOCK_SLUG_HEADER]: HeaderBlockComponent,
  [BLOCK_SLUG_HERO]: HeroBlock,
  [BLOCK_SLUG_HOW_IT_WORKS]: HowItWorksBlock,
  [BLOCK_SLUG_ROADMAP]: RoadmapBlock,
  [BLOCK_SLUG_SPLIT]: SplitBlock,
  [BLOCK_SLUG_STATS]: StatsBlock,
}

export { footerBlocks, headerBlocks, pageBlocks } from "./config"
