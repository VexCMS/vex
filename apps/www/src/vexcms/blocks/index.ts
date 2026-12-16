import type { BlockComponentProps } from "@vexcms/react"
import type { ComponentType } from "react"

import AccessSplitBlock from "./AccessSplit"
import CodegenShowcaseBlock from "./CodegenShowcase"
import ComparisonBlock from "./Comparison"
import {
  BLOCK_SLUG_ACCESS_SPLIT,
  BLOCK_SLUG_CODEGEN_SHOWCASE,
  BLOCK_SLUG_COMPARISON,
  BLOCK_SLUG_CONFIG_LEDGER,
  BLOCK_SLUG_CONVEX_BAND,
  BLOCK_SLUG_CTA,
  BLOCK_SLUG_FAQ,
  BLOCK_SLUG_FIELD_EXPLORER,
  BLOCK_SLUG_FOOTER,
  BLOCK_SLUG_FOUNDING_CHECKOUT,
  BLOCK_SLUG_HEADER,
  BLOCK_SLUG_HOME_HERO,
  BLOCK_SLUG_INCLUDED_LEDGER,
  BLOCK_SLUG_LIVE_DEMO,
  BLOCK_SLUG_PAGE_HERO,
  BLOCK_SLUG_ROADMAP,
  BLOCK_SLUG_ROADMAP_STATS,
  BLOCK_SLUG_SERVICES_PACKAGE,
} from "./constants"
import ConfigLedgerBlock from "./ConfigLedger"
import ConvexBandBlock from "./ConvexBand"
import CTABlock from "./CTA"
import FAQBlock from "./FAQ"
import FieldExplorerBlock from "./FieldExplorer"
import FooterBlock from "./Footer"
import FoundingCheckoutBlock from "./FoundingCheckout"
import HeaderBlock from "./Header"
import HomeHeroBlock from "./HomeHero"
import IncludedLedgerBlock from "./IncludedLedger"
import LiveDemoBlock from "./LiveDemo"
import PageHeroBlock from "./PageHero"
import RoadmapBlock from "./Roadmap"
import RoadmapStatsBlock from "./RoadmapStats"
import ServicesPackageBlock from "./ServicesPackage"

/**
 * Block component map for `RenderBlocks` (Contract 1). Loosely typed as
 * `Record<string, …>` rather than a `TBlock`-keyed `BlockComponents<…>` —
 * the real per-slug `PageBlock` union only exists after `vex generate` runs
 * against this config, so this file can't reference it.
 */
export const blockComponents: Record<string, ComponentType<BlockComponentProps>> = {
  [BLOCK_SLUG_ACCESS_SPLIT]: AccessSplitBlock,
  [BLOCK_SLUG_CODEGEN_SHOWCASE]: CodegenShowcaseBlock,
  [BLOCK_SLUG_COMPARISON]: ComparisonBlock,
  [BLOCK_SLUG_CONFIG_LEDGER]: ConfigLedgerBlock,
  [BLOCK_SLUG_CONVEX_BAND]: ConvexBandBlock,
  [BLOCK_SLUG_CTA]: CTABlock,
  [BLOCK_SLUG_FAQ]: FAQBlock,
  [BLOCK_SLUG_FIELD_EXPLORER]: FieldExplorerBlock,
  [BLOCK_SLUG_LIVE_DEMO]: LiveDemoBlock,
  [BLOCK_SLUG_FOOTER]: FooterBlock,
  [BLOCK_SLUG_FOUNDING_CHECKOUT]: FoundingCheckoutBlock,
  [BLOCK_SLUG_HEADER]: HeaderBlock,
  [BLOCK_SLUG_HOME_HERO]: HomeHeroBlock,
  [BLOCK_SLUG_INCLUDED_LEDGER]: IncludedLedgerBlock,
  [BLOCK_SLUG_PAGE_HERO]: PageHeroBlock,
  [BLOCK_SLUG_ROADMAP]: RoadmapBlock,
  [BLOCK_SLUG_ROADMAP_STATS]: RoadmapStatsBlock,
  [BLOCK_SLUG_SERVICES_PACKAGE]: ServicesPackageBlock,
}

export { footerBlocks, headerBlocks, pageBlocks } from "./config"
