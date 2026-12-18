import { accessSplitBlock } from "./AccessSplit/config"
import { codegenShowcaseBlock } from "./CodegenShowcase/config"
import { comparisonBlock } from "./Comparison/config"
import { configLedgerBlock } from "./ConfigLedger/config"
import { ctaBlock } from "./CTA/config"
import { convexBandBlock } from "./ConvexBand/config"
import { faqBlock } from "./FAQ/config"
import { fieldExplorerBlock } from "./FieldExplorer/config"
import { footerBlock } from "./Footer/config"
import { foundingCheckoutBlock } from "./FoundingCheckout/config"
import { headerBlock } from "./Header/config"
// Block configs only — no React/motion dependencies. Safe to import from
// collections, vex.config.ts, and convex/seed.ts.
import { homeHeroBlock } from "./HomeHero/config"
import { includedLedgerBlock } from "./IncludedLedger/config"
import { liveDemoBlock } from "./LiveDemo/config"
import { pageHeroBlock } from "./PageHero/config"
import { roadmapBlock } from "./Roadmap/config"
import { roadmapStatsBlock } from "./RoadmapStats/config"
import { servicesPackageBlock } from "./ServicesPackage/config"

export const pageBlocks = [
  pageHeroBlock,
  homeHeroBlock,
  configLedgerBlock,
  convexBandBlock,
  roadmapBlock,
  roadmapStatsBlock,
  faqBlock,
  ctaBlock,
  foundingCheckoutBlock,
  fieldExplorerBlock,
  liveDemoBlock,
  includedLedgerBlock,
  codegenShowcaseBlock,
  accessSplitBlock,
  comparisonBlock,
  servicesPackageBlock,
]
export const headerBlocks = [headerBlock]
export const footerBlocks = [footerBlock]

export {
  accessSplitBlock,
  codegenShowcaseBlock,
  comparisonBlock,
  configLedgerBlock,
  convexBandBlock,
  ctaBlock,
  faqBlock,
  fieldExplorerBlock,
  footerBlock,
  foundingCheckoutBlock,
  homeHeroBlock,
  includedLedgerBlock,
  liveDemoBlock,
  pageHeroBlock,
  roadmapBlock,
  roadmapStatsBlock,
  servicesPackageBlock,
}
