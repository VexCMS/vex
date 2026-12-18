import type { BlockComponents } from "@vexcms/react"

import dynamic from "next/dynamic"

import type { FooterBlock, HeaderBlock as HeaderBlockType, PageBlock } from "~/vex.types"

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

/**
 * Block component map for `RenderBlocks` (Contract 1). Keyed by every block
 * union this registry serves — page blocks plus the single-variant header
 * and footer content arrays — so each component's `BlockComponentProps<XBlock>`
 * is narrowed and checked against its slug.
 */
export type AnyBlock = FooterBlock | HeaderBlockType | PageBlock

/**
 * Every entry is `next/dynamic`, not a static import — `blockComponents` is
 * one shared map every page's `SiteHeader`/`SiteFooter`/`PageContent` reads
 * (Contract 1's `RenderBlocks`), so a static import here put EVERY block's
 * client JS (all 18, ~139 KB, including `FoundingCheckout`'s Paddle SDK) in
 * EVERY page's first-load bundle — measured over the site bundle budget on
 * `/` and `/[slug]`, neither of which renders most of these block types.
 * `ssr: true` (the default, named here so it reads as a deliberate choice)
 * keeps each block server-rendered exactly as before — no SSR HTML change,
 * so this cannot shift layout — while Turbopack now ships each block's own
 * client JS as its own chunk, fetched only by a page whose content actually
 * contains that block type.
 */
export const blockComponents: BlockComponents<AnyBlock> = {
  [BLOCK_SLUG_ACCESS_SPLIT]: dynamic(() => import("./AccessSplit"), { ssr: true }),
  [BLOCK_SLUG_CODEGEN_SHOWCASE]: dynamic(() => import("./CodegenShowcase"), { ssr: true }),
  [BLOCK_SLUG_COMPARISON]: dynamic(() => import("./Comparison"), { ssr: true }),
  [BLOCK_SLUG_CONFIG_LEDGER]: dynamic(() => import("./ConfigLedger"), { ssr: true }),
  [BLOCK_SLUG_CONVEX_BAND]: dynamic(() => import("./ConvexBand"), { ssr: true }),
  [BLOCK_SLUG_CTA]: dynamic(() => import("./CTA"), { ssr: true }),
  [BLOCK_SLUG_FAQ]: dynamic(() => import("./FAQ"), { ssr: true }),
  [BLOCK_SLUG_FIELD_EXPLORER]: dynamic(() => import("./FieldExplorer"), { ssr: true }),
  [BLOCK_SLUG_LIVE_DEMO]: dynamic(() => import("./LiveDemo"), { ssr: true }),
  [BLOCK_SLUG_FOOTER]: dynamic(() => import("./Footer"), { ssr: true }),
  [BLOCK_SLUG_FOUNDING_CHECKOUT]: dynamic(() => import("./FoundingCheckout"), { ssr: true }),
  [BLOCK_SLUG_HEADER]: dynamic(() => import("./Header"), { ssr: true }),
  [BLOCK_SLUG_HOME_HERO]: dynamic(() => import("./HomeHero"), { ssr: true }),
  [BLOCK_SLUG_INCLUDED_LEDGER]: dynamic(() => import("./IncludedLedger"), { ssr: true }),
  [BLOCK_SLUG_PAGE_HERO]: dynamic(() => import("./PageHero"), { ssr: true }),
  [BLOCK_SLUG_ROADMAP]: dynamic(() => import("./Roadmap"), { ssr: true }),
  [BLOCK_SLUG_ROADMAP_STATS]: dynamic(() => import("./RoadmapStats"), { ssr: true }),
  [BLOCK_SLUG_SERVICES_PACKAGE]: dynamic(() => import("./ServicesPackage"), { ssr: true }),
}

export { footerBlocks, headerBlocks, pageBlocks } from "./config"
