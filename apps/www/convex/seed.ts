import type { RichTextDocument } from "@vexcms/core";
import type { WithoutSystemFields } from "convex/server";

import { assignArrayItemIds } from "@vexcms/core";
import { saveDraft } from "@vexcms/core/server";

import {
  GLOBAL_SLUG_SITE_SETTINGS,
  LEAD_SOURCES,
  LEAD_STATUSES,
  POLICY_SLUGS,
  PRODUCT_STATUSES,
  TABLE_SLUG_FOOTERS,
  TABLE_SLUG_HEADERS,
  TABLE_SLUG_LEADS,
  TABLE_SLUG_PAGES,
  TABLE_SLUG_POLICIES,
  TABLE_SLUG_POSTS,
  TABLE_SLUG_PRODUCTS,
  TABLE_SLUG_TESTIMONIALS,
  TABLE_SLUG_THEMES,
  TABLE_SLUG_USERS,
  TESTIMONIAL_SOURCES,
} from "~/db/constants";
import { bulletItem, code, heading, link, paragraph } from "~/lib/richTextNodes";
import config from "~/vex.config.server";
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
} from "~/vexcms/blocks/constants";
import { footers, headers, pages, products } from "~/vexcms/collections";
import { create, find, globals, update } from "~/vexcms/api";

import type { Doc } from "./_generated/dataModel";

import { type MutationCtx } from "./_generated/server";
import { vexInternalMutation } from "./vex";

/**
 * `THEME_PRESETS`: "Control × Ember" (brand v2 default; its ember stays the
 * same as "Stark × Ember", only the neutrals moved to a faint cool tint at
 * hue 255) plus the 6 tweakcn theme presets, lifted verbatim from
 * `apps/test/convex/seed.ts`'s `THEME_PRESETS` (32-token light/dark
 * palettes matching `themeColors.ts`'s `ThemeColorTokenKey` set).
 */
const CONTROL_EMBER = {
  name: "Control × Ember",
  fontFamily: "var(--font-geist-sans), Inter, system-ui, sans-serif",
  radius: "4px",
  light: {
    background: "oklch(96.5% 0.003 255)",
    foreground: "oklch(14% 0.006 255)",
    card: "oklch(100% 0 0)",
    cardForeground: "oklch(14% 0.006 255)",
    popover: "oklch(100% 0 0)",
    popoverForeground: "oklch(14% 0.006 255)",
    primary: "oklch(54% 0.175 42)",
    primaryForeground: "oklch(100% 0 0)",
    secondary: "oklch(98% 0.002 255)",
    secondaryForeground: "oklch(14% 0.006 255)",
    muted: "oklch(98% 0.002 255)",
    mutedForeground: "oklch(50% 0.012 255)",
    accent: "oklch(96% 0.025 42)",
    accentForeground: "oklch(52% 0.180 40)",
    destructive: "oklch(54% 0.198 27)",
    destructiveForeground: "oklch(98% 0 0)",
    border: "oklch(86% 0.006 255)",
    input: "oklch(55% 0.01 255)",
    ring: "oklch(60.5% 0.175 42)",
    chart1: "oklch(60.5% 0.175 42)",
    chart2: "oklch(45% 0.008 255)",
    chart3: "oklch(72% 0.100 60)",
    chart4: "oklch(60% 0.040 30)",
    chart5: "oklch(78% 0.006 255)",
    sidebar: "oklch(98% 0.002 255)",
    sidebarForeground: "oklch(14% 0.006 255)",
    sidebarPrimary: "oklch(60.5% 0.175 42)",
    sidebarPrimaryForeground: "oklch(100% 0 0)",
    sidebarAccent: "oklch(96.5% 0.003 255)",
    sidebarAccentForeground: "oklch(14% 0.006 255)",
    sidebarBorder: "oklch(86% 0.006 255)",
    sidebarRing: "oklch(60.5% 0.175 42)",
  },
  dark: {
    background: "oklch(14% 0.006 255)",
    foreground: "oklch(95% 0.004 255)",
    card: "oklch(18% 0.008 255)",
    cardForeground: "oklch(95% 0.004 255)",
    popover: "oklch(18% 0.008 255)",
    popoverForeground: "oklch(95% 0.004 255)",
    primary: "oklch(72% 0.175 50)",
    primaryForeground: "oklch(14% 0.006 255)",
    secondary: "oklch(21% 0.009 255)",
    secondaryForeground: "oklch(95% 0.004 255)",
    muted: "oklch(21% 0.009 255)",
    mutedForeground: "oklch(70% 0.012 255)",
    accent: "oklch(72% 0.175 50 / 0.12)",
    accentForeground: "oklch(72% 0.175 50)",
    destructive: "oklch(63% 0.210 27)",
    destructiveForeground: "oklch(95% 0.004 255)",
    border: "oklch(27% 0.01 255)",
    input: "oklch(42% 0.012 255)",
    ring: "oklch(72% 0.175 50)",
    chart1: "oklch(72% 0.175 50)",
    chart2: "oklch(78% 0.006 255)",
    chart3: "oklch(78% 0.120 65)",
    chart4: "oklch(60% 0.060 30)",
    chart5: "oklch(45% 0.008 255)",
    sidebar: "oklch(10% 0.006 255)",
    sidebarForeground: "oklch(95% 0.004 255)",
    sidebarPrimary: "oklch(72% 0.175 50)",
    sidebarPrimaryForeground: "oklch(14% 0.006 255)",
    sidebarAccent: "oklch(21% 0.009 255)",
    sidebarAccentForeground: "oklch(95% 0.004 255)",
    sidebarBorder: "oklch(27% 0.01 255)",
    sidebarRing: "oklch(72% 0.175 50)",
  },
} as const;

const THEME_PRESETS = [
  CONTROL_EMBER,
  {
    name: "Stark × Ember",
    fontFamily: "var(--font-geist-sans), Inter, system-ui, sans-serif",
    radius: "4px",
    light: {
      background: "oklch(96.1% 0 0)",
      foreground: "oklch(13.7% 0 0)",
      card: "oklch(100% 0 0)",
      cardForeground: "oklch(13.7% 0 0)",
      popover: "oklch(100% 0 0)",
      popoverForeground: "oklch(13.7% 0 0)",
      primary: "oklch(54% 0.175 42)",
      primaryForeground: "oklch(100% 0 0)",
      secondary: "oklch(98% 0 0)",
      secondaryForeground: "oklch(13.7% 0 0)",
      muted: "oklch(98% 0 0)",
      mutedForeground: "oklch(50.5% 0 0)",
      accent: "oklch(96% 0.025 42)",
      accentForeground: "oklch(52% 0.180 40)",
      destructive: "oklch(54% 0.198 27)",
      destructiveForeground: "oklch(98% 0 0)",
      border: "oklch(85% 0 0)",
      input: "oklch(54.6% 0 0)",
      ring: "oklch(60.5% 0.175 42)",
      chart1: "oklch(60.5% 0.175 42)",
      chart2: "oklch(45% 0 0)",
      chart3: "oklch(72% 0.100 60)",
      chart4: "oklch(60% 0.040 30)",
      chart5: "oklch(78% 0 0)",
      sidebar: "oklch(98% 0 0)",
      sidebarForeground: "oklch(13.7% 0 0)",
      sidebarPrimary: "oklch(60.5% 0.175 42)",
      sidebarPrimaryForeground: "oklch(100% 0 0)",
      sidebarAccent: "oklch(96.1% 0 0)",
      sidebarAccentForeground: "oklch(13.7% 0 0)",
      sidebarBorder: "oklch(85% 0 0)",
      sidebarRing: "oklch(60.5% 0.175 42)",
    },
    dark: {
      background: "oklch(13.7% 0 0)",
      foreground: "oklch(95% 0 0)",
      card: "oklch(17.4% 0 0)",
      cardForeground: "oklch(95% 0 0)",
      popover: "oklch(17.4% 0 0)",
      popoverForeground: "oklch(95% 0 0)",
      primary: "oklch(72% 0.175 50)",
      primaryForeground: "oklch(13.7% 0 0)",
      secondary: "oklch(20% 0 0)",
      secondaryForeground: "oklch(95% 0 0)",
      muted: "oklch(20% 0 0)",
      mutedForeground: "oklch(70% 0 0)",
      accent: "oklch(72% 0.175 50 / 0.12)",
      accentForeground: "oklch(72% 0.175 50)",
      destructive: "oklch(63% 0.210 27)",
      destructiveForeground: "oklch(95% 0 0)",
      border: "oklch(25% 0 0)",
      input: "oklch(40% 0 0)",
      ring: "oklch(72% 0.175 50)",
      chart1: "oklch(72% 0.175 50)",
      chart2: "oklch(78% 0 0)",
      chart3: "oklch(78% 0.120 65)",
      chart4: "oklch(60% 0.060 30)",
      chart5: "oklch(45% 0 0)",
      sidebar: "oklch(7% 0 0)",
      sidebarForeground: "oklch(95% 0 0)",
      sidebarPrimary: "oklch(72% 0.175 50)",
      sidebarPrimaryForeground: "oklch(13.7% 0 0)",
      sidebarAccent: "oklch(20% 0 0)",
      sidebarAccentForeground: "oklch(95% 0 0)",
      sidebarBorder: "oklch(25% 0 0)",
      sidebarRing: "oklch(72% 0.175 50)",
    },
  },
  {
    name: "Modern Minimal",
    fontFamily: "Inter, sans-serif",
    radius: "0.375rem",
    light: {
      background: "oklch(100% 0 0)",
      foreground: "oklch(32.11% 0 0)",
      card: "oklch(100% 0 0)",
      cardForeground: "oklch(32.11% 0 0)",
      popover: "oklch(100% 0 0)",
      popoverForeground: "oklch(32.11% 0 0)",
      primary: "oklch(62.31% 0.18801 259.81)",
      primaryForeground: "oklch(100% 0 0)",
      secondary: "oklch(96.7% 0.00287 264.54)",
      secondaryForeground: "oklch(44.61% 0.02631 256.8)",
      muted: "oklch(98.46% 0.00171 247.84)",
      mutedForeground: "oklch(55.1% 0.02336 264.36)",
      accent: "oklch(95.14% 0.02503 236.82)",
      accentForeground: "oklch(37.91% 0.13776 265.52)",
      destructive: "oklch(63.68% 0.20785 25.33)",
      destructiveForeground: "oklch(100% 0 0)",
      border: "oklch(92.76% 0.00581 264.53)",
      input: "oklch(92.76% 0.00581 264.53)",
      ring: "oklch(62.31% 0.18801 259.81)",
      chart1: "oklch(62.31% 0.18801 259.81)",
      chart2: "oklch(54.61% 0.21521 262.88)",
      chart3: "oklch(48.82% 0.21717 264.38)",
      chart4: "oklch(42.44% 0.18087 265.64)",
      chart5: "oklch(37.91% 0.13776 265.52)",
      sidebar: "oklch(98.46% 0.00171 247.84)",
      sidebarForeground: "oklch(32.11% 0 0)",
      sidebarPrimary: "oklch(62.31% 0.18801 259.81)",
      sidebarPrimaryForeground: "oklch(100% 0 0)",
      sidebarAccent: "oklch(95.14% 0.02503 236.82)",
      sidebarAccentForeground: "oklch(37.91% 0.13776 265.52)",
      sidebarBorder: "oklch(92.76% 0.00581 264.53)",
      sidebarRing: "oklch(62.31% 0.18801 259.81)",
    },
    dark: {
      background: "oklch(20.46% 0 0)",
      foreground: "oklch(92.19% 0 0)",
      card: "oklch(26.86% 0 0)",
      cardForeground: "oklch(92.19% 0 0)",
      popover: "oklch(26.86% 0 0)",
      popoverForeground: "oklch(92.19% 0 0)",
      primary: "oklch(62.31% 0.18801 259.81)",
      primaryForeground: "oklch(100% 0 0)",
      secondary: "oklch(26.86% 0 0)",
      secondaryForeground: "oklch(92.19% 0 0)",
      muted: "oklch(23.93% 0 0)",
      mutedForeground: "oklch(71.55% 0 0)",
      accent: "oklch(37.91% 0.13776 265.52)",
      accentForeground: "oklch(88.23% 0.05706 254.13)",
      destructive: "oklch(63.68% 0.20785 25.33)",
      destructiveForeground: "oklch(100% 0 0)",
      border: "oklch(37.15% 0 0)",
      input: "oklch(37.15% 0 0)",
      ring: "oklch(62.31% 0.18801 259.81)",
      chart1: "oklch(71.37% 0.14338 254.62)",
      chart2: "oklch(62.31% 0.18801 259.81)",
      chart3: "oklch(54.61% 0.21521 262.88)",
      chart4: "oklch(48.82% 0.21717 264.38)",
      chart5: "oklch(42.44% 0.18087 265.64)",
      sidebar: "oklch(20.46% 0 0)",
      sidebarForeground: "oklch(92.19% 0 0)",
      sidebarPrimary: "oklch(62.31% 0.18801 259.81)",
      sidebarPrimaryForeground: "oklch(100% 0 0)",
      sidebarAccent: "oklch(37.91% 0.13776 265.52)",
      sidebarAccentForeground: "oklch(88.23% 0.05706 254.13)",
      sidebarBorder: "oklch(37.15% 0 0)",
      sidebarRing: "oklch(62.31% 0.18801 259.81)",
    },
  },
  {
    name: "Violet Bloom",
    fontFamily: "Plus Jakarta Sans, sans-serif",
    radius: "1.4rem",
    light: {
      background: "oklch(99.4% 0 0)",
      foreground: "oklch(0% 0 0)",
      card: "oklch(99.4% 0 0)",
      cardForeground: "oklch(0% 0 0)",
      popover: "oklch(99.11% 0 0)",
      popoverForeground: "oklch(0% 0 0)",
      primary: "oklch(53.93% 0.27129 286.75)",
      primaryForeground: "oklch(100% 0 0)",
      secondary: "oklch(95.4% 0.00626 255.48)",
      secondaryForeground: "oklch(13.44% 0 0)",
      muted: "oklch(97.02% 0 0)",
      mutedForeground: "oklch(43.86% 0 0)",
      accent: "oklch(93.93% 0.02876 266.37)",
      accentForeground: "oklch(54.45% 0.19034 259.48)",
      destructive: "oklch(62.9% 0.19024 23.07)",
      destructiveForeground: "oklch(100% 0 0)",
      border: "oklch(93% 0.00939 286.22)",
      input: "oklch(94.01% 0 0)",
      ring: "oklch(0% 0 0)",
      chart1: "oklch(74.59% 0.14834 156.45)",
      chart2: "oklch(53.93% 0.27129 286.75)",
      chart3: "oklch(73.36% 0.17578 50.55)",
      chart4: "oklch(58.28% 0.18094 259.73)",
      chart5: "oklch(55.9% 0 0)",
      sidebar: "oklch(97.77% 0.00513 247.88)",
      sidebarForeground: "oklch(0% 0 0)",
      sidebarPrimary: "oklch(0% 0 0)",
      sidebarPrimaryForeground: "oklch(100% 0 0)",
      sidebarAccent: "oklch(94.01% 0 0)",
      sidebarAccentForeground: "oklch(0% 0 0)",
      sidebarBorder: "oklch(94.01% 0 0)",
      sidebarRing: "oklch(0% 0 0)",
    },
    dark: {
      background: "oklch(22.23% 0.00601 271.14)",
      foreground: "oklch(95.51% 0 0)",
      card: "oklch(25.68% 0.00762 274.65)",
      cardForeground: "oklch(95.51% 0 0)",
      popover: "oklch(25.68% 0.00762 274.65)",
      popoverForeground: "oklch(95.51% 0 0)",
      primary: "oklch(61.32% 0.22941 291.74)",
      primaryForeground: "oklch(100% 0 0)",
      secondary: "oklch(29.4% 0.01301 272.93)",
      secondaryForeground: "oklch(95.51% 0 0)",
      muted: "oklch(29.4% 0.01301 272.93)",
      mutedForeground: "oklch(70.58% 0 0)",
      accent: "oklch(27.95% 0.03685 260.03)",
      accentForeground: "oklch(78.57% 0.11535 246.66)",
      destructive: "oklch(71.06% 0.16615 22.22)",
      destructiveForeground: "oklch(100% 0 0)",
      border: "oklch(32.89% 0.00922 268.38)",
      input: "oklch(32.89% 0.00922 268.38)",
      ring: "oklch(61.32% 0.22941 291.74)",
      chart1: "oklch(80.03% 0.18206 151.71)",
      chart2: "oklch(61.32% 0.22941 291.74)",
      chart3: "oklch(80.77% 0.10349 19.57)",
      chart4: "oklch(66.91% 0.15686 260.11)",
      chart5: "oklch(70.58% 0 0)",
      sidebar: "oklch(20.11% 0.00394 286.04)",
      sidebarForeground: "oklch(95.51% 0 0)",
      sidebarPrimary: "oklch(61.32% 0.22941 291.74)",
      sidebarPrimaryForeground: "oklch(100% 0 0)",
      sidebarAccent: "oklch(29.4% 0.01301 272.93)",
      sidebarAccentForeground: "oklch(61.32% 0.22941 291.74)",
      sidebarBorder: "oklch(32.89% 0.00922 268.38)",
      sidebarRing: "oklch(61.32% 0.22941 291.74)",
    },
  },
  {
    name: "T3 Chat",
    fontFamily: "var(--font-geist-sans), Inter, system-ui, sans-serif",
    radius: "0.5rem",
    light: {
      background: "oklch(97.54% 0.00844 325.64)",
      foreground: "oklch(32.57% 0.11612 325.04)",
      card: "oklch(97.54% 0.00844 325.64)",
      cardForeground: "oklch(32.57% 0.11612 325.04)",
      popover: "oklch(100% 0 0)",
      popoverForeground: "oklch(32.57% 0.11612 325.04)",
      primary: "oklch(53.16% 0.14089 355.2)",
      primaryForeground: "oklch(100% 0 0)",
      secondary: "oklch(86.96% 0.06751 334.9)",
      secondaryForeground: "oklch(44.48% 0.13406 324.8)",
      muted: "oklch(93.95% 0.02604 331.55)",
      mutedForeground: "oklch(49.24% 0.12445 324.45)",
      accent: "oklch(86.96% 0.06751 334.9)",
      accentForeground: "oklch(44.48% 0.13406 324.8)",
      destructive: "oklch(52.48% 0.13678 20.83)",
      destructiveForeground: "oklch(100% 0 0)",
      border: "oklch(85.68% 0.08288 328.91)",
      input: "oklch(85.17% 0.05582 336.6)",
      ring: "oklch(59.16% 0.21798 0.58)",
      chart1: "oklch(60.38% 0.23628 344.47)",
      chart2: "oklch(44.45% 0.22507 300.62)",
      chart3: "oklch(37.9% 0.04376 226.15)",
      chart4: "oklch(83.3% 0.11852 88.35)",
      chart5: "oklch(78.43% 0.12563 59)",
      sidebar: "oklch(93.6% 0.02881 320.58)",
      sidebarForeground: "oklch(49.48% 0.19094 354.54)",
      sidebarPrimary: "oklch(39.63% 0.02513 285.2)",
      sidebarPrimaryForeground: "oklch(96.68% 0.01243 337.52)",
      sidebarAccent: "oklch(97.89% 0.00132 106.42)",
      sidebarAccentForeground: "oklch(39.63% 0.02513 285.2)",
      sidebarBorder: "oklch(93.83% 0.00255 48.72)",
      sidebarRing: "oklch(59.16% 0.21798 0.58)",
    },
    dark: {
      background: "oklch(24.09% 0.0201 307.53)",
      foreground: "oklch(83.98% 0.03874 309.54)",
      card: "oklch(28.03% 0.02323 307.54)",
      cardForeground: "oklch(84.56% 0.03016 341.46)",
      popover: "oklch(15.48% 0.01316 338.9)",
      popoverForeground: "oklch(96.47% 0.00914 341.8)",
      primary: "oklch(46.07% 0.18535 4.1)",
      primaryForeground: "oklch(85.6% 0.06185 346.37)",
      secondary: "oklch(31.37% 0.03057 310.06)",
      secondaryForeground: "oklch(84.83% 0.03825 307.96)",
      muted: "oklch(26.34% 0.02189 309.47)",
      mutedForeground: "oklch(79.4% 0.0372 307.1)",
      accent: "oklch(36.49% 0.05079 308.49)",
      accentForeground: "oklch(96.47% 0.00914 341.8)",
      destructive: "oklch(22.58% 0.05243 12.61)",
      destructiveForeground: "oklch(100% 0 0)",
      border: "oklch(32.86% 0.01535 343.45)",
      input: "oklch(33.87% 0.0195 332.83)",
      ring: "oklch(59.16% 0.21798 0.58)",
      chart1: "oklch(53.16% 0.14089 355.2)",
      chart2: "oklch(56.33% 0.19123 306.86)",
      chart3: "oklch(72.27% 0.1502 60.58)",
      chart4: "oklch(61.93% 0.20294 312.74)",
      chart5: "oklch(61.18% 0.2093 6.14)",
      sidebar: "oklch(18.93% 0.01632 331.05)",
      sidebarForeground: "oklch(86.07% 0.02927 343.66)",
      sidebarPrimary: "oklch(48.82% 0.21717 264.38)",
      sidebarPrimaryForeground: "oklch(100% 0 0)",
      sidebarAccent: "oklch(23.37% 0.02608 338.2)",
      sidebarAccentForeground: "oklch(96.74% 0.00133 286.38)",
      sidebarBorder: "oklch(0% 0 0)",
      sidebarRing: "oklch(59.16% 0.21798 0.58)",
    },
  },
  {
    name: "Caffeine",
    fontFamily:
      "ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
    radius: "0.5rem",
    light: {
      background: "oklch(98.21% 0 0)",
      foreground: "oklch(24.35% 0 0)",
      card: "oklch(99.11% 0 0)",
      cardForeground: "oklch(24.35% 0 0)",
      popover: "oklch(99.11% 0 0)",
      popoverForeground: "oklch(24.35% 0 0)",
      primary: "oklch(43.41% 0.0392 41.99)",
      primaryForeground: "oklch(100% 0 0)",
      secondary: "oklch(92% 0.0651 74.37)",
      secondaryForeground: "oklch(34.99% 0.0685 40.83)",
      muted: "oklch(95.21% 0 0)",
      mutedForeground: "oklch(50.32% 0 0)",
      accent: "oklch(93.1% 0 0)",
      accentForeground: "oklch(24.35% 0 0)",
      destructive: "oklch(62.71% 0.1936 33.34)",
      destructiveForeground: "oklch(100% 0 0)",
      border: "oklch(88.22% 0 0)",
      input: "oklch(88.22% 0 0)",
      ring: "oklch(43.41% 0.0392 41.99)",
      chart1: "oklch(43.41% 0.0392 41.99)",
      chart2: "oklch(92% 0.0651 74.37)",
      chart3: "oklch(93.1% 0 0)",
      chart4: "oklch(93.67% 0.0523 75.5)",
      chart5: "oklch(43.38% 0.0437 41.67)",
      sidebar: "oklch(98.81% 0 0)",
      sidebarForeground: "oklch(26.45% 0 0)",
      sidebarPrimary: "oklch(32.5% 0 0)",
      sidebarPrimaryForeground: "oklch(98.81% 0 0)",
      sidebarAccent: "oklch(97.61% 0 0)",
      sidebarAccentForeground: "oklch(32.5% 0 0)",
      sidebarBorder: "oklch(94.01% 0 0)",
      sidebarRing: "oklch(77.31% 0 0)",
    },
    dark: {
      background: "oklch(17.76% 0 0)",
      foreground: "oklch(94.91% 0 0)",
      card: "oklch(21.34% 0 0)",
      cardForeground: "oklch(94.91% 0 0)",
      popover: "oklch(21.34% 0 0)",
      popoverForeground: "oklch(94.91% 0 0)",
      primary: "oklch(92.47% 0.0524 66.17)",
      primaryForeground: "oklch(20.29% 0.024 200.2)",
      secondary: "oklch(31.63% 0.019 63.7)",
      secondaryForeground: "oklch(92.47% 0.0524 66.17)",
      muted: "oklch(25.2% 0 0)",
      mutedForeground: "oklch(76.99% 0 0)",
      accent: "oklch(28.5% 0 0)",
      accentForeground: "oklch(94.91% 0 0)",
      destructive: "oklch(62.71% 0.1936 33.34)",
      destructiveForeground: "oklch(100% 0 0)",
      border: "oklch(23.51% 0.0115 91.75)",
      input: "oklch(40.17% 0 0)",
      ring: "oklch(92.47% 0.0524 66.17)",
      chart1: "oklch(92.47% 0.0524 66.17)",
      chart2: "oklch(31.63% 0.019 63.7)",
      chart3: "oklch(28.5% 0 0)",
      chart4: "oklch(34.81% 0.0219 67)",
      chart5: "oklch(92.45% 0.0533 67.09)",
      sidebar: "oklch(21.03% 0.0059 285.89)",
      sidebarForeground: "oklch(96.74% 0.0013 286.38)",
      sidebarPrimary: "oklch(48.82% 0.2172 264.38)",
      sidebarPrimaryForeground: "oklch(100% 0 0)",
      sidebarAccent: "oklch(27.39% 0.0055 286.03)",
      sidebarAccentForeground: "oklch(96.74% 0.0013 286.38)",
      sidebarBorder: "oklch(27.39% 0.0055 286.03)",
      sidebarRing: "oklch(87.11% 0.0055 286.29)",
    },
  },
  {
    name: "Sage Garden",
    fontFamily: "Antic, ui-sans-serif, sans-serif, system-ui",
    radius: "0.35rem",
    light: {
      background: "oklch(97.61% 0.0041 91.45)",
      foreground: "oklch(24.17% 0.0298 269.88)",
      card: "oklch(100% 0 0)",
      cardForeground: "oklch(24.17% 0.0298 269.88)",
      popover: "oklch(100% 0 0)",
      popoverForeground: "oklch(24.17% 0.0298 269.88)",
      primary: "oklch(63.33% 0.0309 154.9)",
      primaryForeground: "oklch(100% 0 0)",
      secondary: "oklch(85.96% 0.0291 119.99)",
      secondaryForeground: "oklch(24.17% 0.0298 269.88)",
      muted: "oklch(92.51% 0.0071 88.64)",
      mutedForeground: "oklch(55.1% 0.0234 264.36)",
      accent: "oklch(82.42% 0.0221 136.61)",
      accentForeground: "oklch(24.17% 0.0298 269.88)",
      destructive: "oklch(56.24% 0.1743 26.14)",
      destructiveForeground: "oklch(100% 0 0)",
      border: "oklch(92.51% 0.0071 88.64)",
      input: "oklch(100% 0 0)",
      ring: "oklch(63.33% 0.0309 154.9)",
      chart1: "oklch(63.33% 0.0309 154.9)",
      chart2: "oklch(72.09% 0.0489 120.95)",
      chart3: "oklch(67.44% 0.0427 136.01)",
      chart4: "oklch(55.1% 0.0234 264.36)",
      chart5: "oklch(92.51% 0.0071 88.64)",
      sidebar: "oklch(98.45% 0.0026 106.45)",
      sidebarForeground: "oklch(24.17% 0.0298 269.88)",
      sidebarPrimary: "oklch(63.33% 0.0309 154.9)",
      sidebarPrimaryForeground: "oklch(100% 0 0)",
      sidebarAccent: "oklch(92.51% 0.0071 88.64)",
      sidebarAccentForeground: "oklch(24.17% 0.0298 269.88)",
      sidebarBorder: "oklch(92.51% 0.0071 88.64)",
      sidebarRing: "oklch(63.33% 0.0309 154.9)",
    },
    dark: {
      background: "oklch(14.48% 0 0)",
      foreground: "oklch(97.02% 0 0)",
      card: "oklch(18.22% 0 0)",
      cardForeground: "oklch(97.02% 0 0)",
      popover: "oklch(18.22% 0 0)",
      popoverForeground: "oklch(97.02% 0 0)",
      primary: "oklch(63.33% 0.0309 154.9)",
      primaryForeground: "oklch(0% 0 0)",
      secondary: "oklch(21.78% 0 0)",
      secondaryForeground: "oklch(97.02% 0 0)",
      muted: "oklch(21.78% 0 0)",
      mutedForeground: "oklch(70.58% 0 0)",
      accent: "oklch(37.09% 0.0248 153.98)",
      accentForeground: "oklch(97.02% 0 0)",
      destructive: "oklch(63.68% 0.2078 25.33)",
      destructiveForeground: "oklch(100% 0 0)",
      border: "oklch(28.5% 0 0)",
      input: "oklch(18.22% 0 0)",
      ring: "oklch(63.33% 0.0309 154.9)",
      chart1: "oklch(63.33% 0.0309 154.9)",
      chart2: "oklch(72.09% 0.0489 120.95)",
      chart3: "oklch(67.44% 0.0427 136.01)",
      chart4: "oklch(55.1% 0.0234 264.36)",
      chart5: "oklch(50.96% 0.0289 152.35)",
      sidebar: "oklch(16.84% 0 0)",
      sidebarForeground: "oklch(97.02% 0 0)",
      sidebarPrimary: "oklch(63.33% 0.0309 154.9)",
      sidebarPrimaryForeground: "oklch(100% 0 0)",
      sidebarAccent: "oklch(21.78% 0 0)",
      sidebarAccentForeground: "oklch(97.02% 0 0)",
      sidebarBorder: "oklch(28.5% 0 0)",
      sidebarRing: "oklch(63.33% 0.0309 154.9)",
    },
  },
];

/** The legal entity that operates VexCMS. Paddle verifies this name, so the Paddle domain review waits until the state confirms the LLC-2 rename. */
const LEGAL_ENTITY_NAME = "VexCMS LLC";

/** The entity's registered agent address, published in the privacy notice. */
const LEGAL_ENTITY_ADDRESS = "2108 N St, Ste N, Sacramento, CA 95816";

/** "Last updated" on every policy: the date their text last changed. Bump it with any wording change. */
const POLICIES_LAST_UPDATED = Date.UTC(2026, 11, 12);

const PADDLE_BUYER_TERMS_URL = "https://www.paddle.com/legal/checkout-buyer-terms";
const PADDLE_PRIVACY_URL = "https://www.paddle.com/legal/privacy";

/** A `mailto:` link node whose visible text is the address itself. */
function mailto(address: string) {
  return link({ url: `mailto:${address}`, text: address });
}

/** The terms of service: Paddle's seller minimums plus founding membership. */
const termsBody: RichTextDocument = [
  heading({ level: 2, text: "Who we are" }),
  paragraph(
    `VexCMS (vexcms.dev and the paid add-ons sold there) is operated by ${LEGAL_ENTITY_NAME}. "We", "us" and "our" mean ${LEGAL_ENTITY_NAME}. When you buy something here, your contract is with ${LEGAL_ENTITY_NAME}.`,
  ),
  heading({ level: 2, text: "Accepting these terms" }),
  paragraph(
    "By using this site or buying anything on it, you agree to these terms. If you don't agree, don't use the site or buy from it.",
  ),
  heading({ level: 2, text: "Open-source software" }),
  paragraph(
    "The VexCMS core is open source under the ",
    link({ url: "https://github.com/VexCMS/vex/blob/master/LICENSE", text: "Apache License 2.0" }),
    ". That licence, not these terms, governs your use of the open-source code. These terms cover this website, the live demo and anything you buy here.",
  ),
  heading({ level: 2, text: "Purchases and Paddle" }),
  paragraph(
    "Our order process is conducted by our online reseller Paddle.com. Paddle.com is the merchant of record for all our orders and provides all customer service inquiries.",
  ),
  paragraph(
    "Payment, taxes, cancellations and refunds are handled by Paddle under ",
    link({ url: PADDLE_BUYER_TERMS_URL, text: "Paddle's buyer terms" }),
    ". Our ",
    link({ url: "/refunds", text: "refund policy" }),
    " explains when you can get your money back.",
  ),
  heading({ level: 2, text: "Your account" }),
  // LAWYER REVIEW: account required, one membership per account
  paragraph(
    "Buying founding membership requires a vexcms.dev account. Keep your sign-in details safe: you're responsible for what happens under your account. A founding membership belongs to the account that bought it, one per account, and can't be transferred. Deleting your account doesn't refund a purchase; the refund policy covers that.",
  ),
  heading({ level: 2, text: "Founding membership" }),
  // LAWYER REVIEW: what founding membership sells
  paragraph(
    "Founding membership is a one-time payment. Until Pro launches, it gives you priority on your own bug reports: we triage and fix bugs you report before others. Feature requests aren't bugs and get no priority. Your votes on roadmap and feature-request discussions also carry extra weight, with no end date. Both use the GitHub username from your GitHub sign-in, or the one you enter at checkout, which is optional.",
  ),
  paragraph(
    "When Pro launches, bug-report priority ends, your extra vote weight stays, and founding members get Pro free, as described below.",
  ),
  // LAWYER REVIEW: goodwill Pro licence, not part of the purchase
  paragraph(
    "As a thank-you, founding members get a free licence to Pro for their own projects when it launches. That's a commitment from us on top of what you pay for, not the thing you're buying. It doesn't cover client work under the Agency tier or an enterprise contract; those are priced and handled separately.",
  ),
  // LAWYER REVIEW: back the project, not an investment
  paragraph(
    "This is not an investment. There's no profit share, no equity and no return beyond founding membership itself. You're backing a project you want to see built.",
  ),
  // LAWYER REVIEW: listing consent
  paragraph(
    "A founding member is listed in the Founding members section of the VexCMS README only if they opt in, before paying or right after, under a display name they choose. You can opt out at any time by emailing ",
    mailto("business@vexcms.dev"),
    ", and a refunded purchase is removed from the list.",
  ),
  heading({ level: 2, text: "Acceptable use" }),
  paragraph("You may not use this site, the live demo or anything bought here to:"),
  bulletItem("break the law or help someone else break it"),
  bulletItem("commit fraud or send spam"),
  bulletItem("infringe anyone's intellectual property"),
  bulletItem(
    "interfere with the site's security, including spreading malware, probing or scanning for vulnerabilities, or scraping it at a volume that degrades it",
  ),
  paragraph(
    "Report security issues through ",
    link({ url: "https://github.com/VexCMS/vex/security/policy", text: "the security policy" }),
    ", never by attacking the live site.",
  ),
  heading({ level: 2, text: "Intellectual property" }),
  paragraph(
    "Apart from the open-source code, we own this site, the paid add-ons, and the VexCMS name and logo. Use the logo only as the ",
    link({ url: "/brand", text: "brand page" }),
    " describes. Buying a licence gives you the right to use what it covers; it doesn't transfer ownership.",
  ),
  heading({ level: 2, text: "Service level" }),
  paragraph(
    "We work to keep the site and the live demo available, but we don't guarantee they will be uninterrupted or error-free. The demo may be reset at any time.",
  ),
  heading({ level: 2, text: "Suspension and termination" }),
  paragraph(
    "We may suspend or end your access to the site or to a licence for a material breach of these terms, non-payment (including a reversed payment), a security or fraud risk, or repeated or serious violations.",
  ),
  // LAWYER REVIEW: warranty disclaimer and liability cap
  heading({ level: 2, text: "Disclaimer and limitation of liability" }),
  paragraph(
    "To the extent the law allows, the site and everything sold here are provided \"as is\", without warranties of any kind, our total liability for any claim connected to these terms is limited to the amount you paid us in the 12 months before the claim, and we aren't liable for indirect or consequential losses. Nothing in these terms limits rights you have as a consumer that can't be limited by contract.",
  ),
  // LAWYER REVIEW: governing law and venue
  heading({ level: 2, text: "Governing law" }),
  paragraph(
    "These terms are governed by the laws of the State of California. Disputes go to the state or federal courts located in Sacramento County, California. If you're a consumer, you also keep the protection of the mandatory laws of the country where you live.",
  ),
  heading({ level: 2, text: "Changes" }),
  paragraph(
    "We may update these terms. The date at the top shows the latest change, and changes apply from the moment they're posted.",
  ),
  heading({ level: 2, text: "Contact" }),
  paragraph("Questions about these terms: ", mailto("support@vexcms.dev"), "."),
];

/** The refund policy: Paddle's 14-day minimum. */
const refundsBody: RichTextDocument = [
  heading({ level: 2, text: "14 days, no questions asked" }),
  paragraph(
    "You can get a full refund on any purchase within 14 days of buying it, for any reason.",
  ),
  heading({ level: 2, text: "How to ask for a refund" }),
  paragraph(
    "Paddle, our reseller and merchant of record, processes every refund. Request one at ",
    link({ url: "https://paddle.net", text: "paddle.net" }),
    " with the email address you bought with, or email ",
    mailto("support@vexcms.dev"),
    " and we'll arrange it. Refunds go back to the original payment method. Paddle's own refund rights under ",
    link({ url: PADDLE_BUYER_TERMS_URL, text: "its buyer terms" }),
    " apply as well.",
  ),
  heading({ level: 2, text: "What a refund ends" }),
  paragraph(
    "A refund ends the founding membership it paid for, including the free Pro licence, and removes your name from the Founding members list.",
  ),
  heading({ level: 2, text: "Services" }),
  paragraph(
    "Agency services aren't sold through Paddle. Cancellations and refunds for a services project follow the agreement you sign for it.",
  ),
  heading({ level: 2, text: "Contact" }),
  paragraph("Questions about refunds: ", mailto("support@vexcms.dev"), "."),
];

/** The privacy notice: every data flow on vexcms.dev, its legal basis, recipients and retention. */
const privacyBody: RichTextDocument = [
  heading({ level: 2, text: "Who we are" }),
  paragraph(
    `vexcms.dev is operated by ${LEGAL_ENTITY_NAME}, ${LEGAL_ENTITY_ADDRESS}, USA. ${LEGAL_ENTITY_NAME} is the controller of the personal data described here. Questions about privacy or this notice: `,
    mailto("hello@vexcms.dev"),
    ".",
  ),
  heading({ level: 2, text: "What we collect, and why" }),
  heading({ level: 3, text: "Site analytics" }),
  paragraph(
    "Anonymous, aggregated analytics through Vercel Web Analytics and Vercel Speed Insights. Browsing the site, reading the docs and opening the read-only live demo need no account. Legal basis: legitimate interest in understanding how the site is used.",
  ),
  paragraph(
    "Vercel Web Analytics identifies visitors by a hash of the incoming request that resets every 24 hours, not a cookie or your IP address. Per page view it records the event timestamp, URL, dynamic path, referrer, filtered query parameters, country/region/city, device and browser, device type, and script version. Full policy: ",
    link({
      url: "https://vercel.com/docs/analytics/privacy-policy",
      text: "Vercel Web Analytics' privacy policy",
    }),
    ".",
  ),
  paragraph(
    "Vercel Speed Insights samples 5% of page views on this site and records anonymous Web Vitals — route, network speed, browser, device, country, and the vital's value — none of it tied to an individual visitor or IP address. Full policy: ",
    link({
      url: "https://vercel.com/docs/speed-insights/privacy-policy",
      text: "Vercel Speed Insights' privacy policy",
    }),
    ".",
  ),
  heading({ level: 3, text: "The live demo" }),
  paragraph(
    "The demo opens the admin panel read-only, with no account and no session: you can browse every collection, but nothing you do is saved. Sign-up and anonymous sign-in requests are rate-limited using a salted one-way hash of your IP address, and the raw IP address is never stored. Anonymous accounts created through the auth API are deleted 24 hours after they're created. Legal basis: legitimate interest in keeping the demo secure.",
  ),
  heading({ level: 3, text: "CLI telemetry" }),
  paragraph(
    "create-vexcms and vex collect pseudonymous usage telemetry by default: events carry a random project id committed to package.json, so we can follow one project over time without knowing whose it is. No name, email, IP address, file path or project content is sent. Opt out at any time with vex telemetry disable, DO_NOT_TRACK=1, or VEX_TELEMETRY_DISABLED=1. Full field list: ",
    link({ url: "https://docs.vexcms.dev/guides/telemetry/", text: "the telemetry field list" }),
    ". Legal basis: legitimate interest in deciding what to build next.",
  ),
  heading({ level: 3, text: "Runtime telemetry from deployed sites" }),
  paragraph(
    "Every deployed VexCMS admin panel sends two pseudonymous runtime events: one per server process, and at most one per editor per day, tied to a hash of your Convex deployment name, never the deployment itself. Each editor appears only as a one-way hash, so we can count distinct and returning editors but never tell who they are; no domain, IP address, or raw user id is ever sent. We collect this on the basis of legitimate interest (deciding what to build next), keep it to the maintainers, and keep it until you ask us to delete it: email ",
    mailto("hello@vexcms.dev"),
    " with the project id vex telemetry status prints. Turn it off with telemetry: false in your server config, or DO_NOT_TRACK=1 or VEX_TELEMETRY_DISABLED=1 in the site's environment.",
  ),
  paragraph(
    "Events arrive at telemetry.vexcms.dev, where Vercel's firewall rate-limits requests by IP address. That check sees the address but never stores it. Full field list: ",
    link({ url: "https://docs.vexcms.dev/guides/telemetry/", text: "the telemetry field list" }),
    ".",
  ),
  heading({ level: 3, text: "Release emails" }),
  paragraph(
    "If you subscribe, your email address is stored by Buttondown, which runs the list and sends one email per release. Legal basis: your consent, which you withdraw by unsubscribing. Buttondown's privacy policy: ",
    link({ url: "https://buttondown.com/legal/privacy", text: "Buttondown's privacy policy" }),
    ".",
  ),
  heading({ level: 3, text: "Your account" }),
  // LAWYER REVIEW: account record and deletion
  paragraph(
    "Buying founding membership needs a vexcms.dev account; browsing, the docs and the read-only demo still don't. Your account stores your name and email address, and either a hashed password or, if you sign in with GitHub, your GitHub user id, username, profile picture address and an encrypted GitHub access token used only to sign you in. Each session stores a token, its expiry and your browser's user agent; we don't record your IP address. Legal basis: performing our contract with you. You can delete your account on your account page at any time; deletion is permanent.",
  ),
  heading({ level: 3, text: "Founding member purchases" }),
  paragraph(
    "Purchases go through Paddle, our reseller and merchant of record. Paddle collects your payment and billing details as an independent controller under ",
    link({ url: PADDLE_PRIVACY_URL, text: "its own privacy notice" }),
    "; we never see your card details. From Paddle we receive your email address, name, country, and Paddle's customer and transaction ids. Your checkout carries your account id to Paddle, and we keep your purchase record tied to your account. If you signed in with GitHub we use that username; otherwise you can enter one before paying. A README display name you choose travels the same way. Deleting your account removes the tie; the purchase record itself stays as long as tax and accounting law requires. We use these to prioritise your bug reports, weight your roadmap votes, honour the free Pro licence, answer support requests and handle refunds. Legal basis: performing our contract with you.",
  ),
  // LAWYER REVIEW: listing consent
  heading({ level: 3, text: "The Founding members list" }),
  paragraph(
    "If you opt in (before paying or right after), we publish the display name you choose (never your billing name) in the Founding members section of the VexCMS README. Legal basis: your consent. Withdraw it at any time by emailing ",
    mailto("business@vexcms.dev"),
    ", and we remove the name at the next README update. A refund removes it too.",
  ),
  heading({ level: 3, text: "Email you send us" }),
  paragraph(
    "Email to ",
    mailto("hello@vexcms.dev"),
    ", ",
    mailto("support@vexcms.dev"),
    ", ",
    mailto("agency@vexcms.dev"),
    ", ",
    mailto("business@vexcms.dev"),
    " or ",
    mailto("security@vexcms.dev"),
    " is stored in Google Workspace. We use it to answer you. Legal basis: legitimate interest in replying, or the steps toward a contract you asked for.",
  ),
  heading({ level: 3, text: "Agency clients" }),
  paragraph(
    "Services clients are invoiced through Stripe, which processes the invoice and payment details. Legal basis: performing our contract with you.",
  ),
  heading({ level: 2, text: "Cookies and local storage" }),
  paragraph(
    "Analytics use no cookies: Vercel Web Analytics and Speed Insights are cookieless. The admin panel keeps two preference cookies scoped to /admin (layout and list-view settings; see ",
    link({ url: "https://docs.vexcms.dev/guides/admin-cookies/", text: "the admin cookies guide" }),
    "), and signing in sets a session cookie. Your light or dark theme choice is kept in your browser's local storage.",
  ),
  paragraph(
    "When you open a checkout, Paddle's checkout script (Paddle.js) loads and may set the cookies Paddle needs to run the checkout and prevent fraud. It doesn't load anywhere else on the site. See ",
    link({ url: PADDLE_PRIVACY_URL, text: "Paddle's privacy notice" }),
    ".",
  ),
  heading({ level: 2, text: "Who receives your data" }),
  bulletItem("Vercel: hosting, analytics and the telemetry endpoint's firewall"),
  bulletItem("Convex: the database behind the site, the live demo and telemetry"),
  bulletItem("Buttondown: release emails"),
  bulletItem("Google Workspace: email"),
  bulletItem("GitHub: signing in with GitHub, as an independent controller"),
  bulletItem("Paddle: purchases, as merchant of record and an independent controller"),
  bulletItem("Stripe: services invoices"),
  bulletItem("Professional advisers, and authorities where the law requires it"),
  paragraph("We don't sell personal data."),
  heading({ level: 2, text: "International transfers" }),
  paragraph(
    "We and these providers process data in the United States. Where data from the EEA or the UK is transferred there, we rely on each provider's standard contractual clauses or another lawful transfer mechanism.",
  ),
  heading({ level: 2, text: "How long we keep it" }),
  bulletItem("Analytics: as Vercel's policies describe"),
  bulletItem("Anonymous demo accounts: 24 hours"),
  bulletItem("Accounts: until you delete yours"),
  bulletItem("CLI and runtime telemetry: until you ask us to delete it"),
  bulletItem(
    "Purchase records: while the founding membership exists, then as long as tax and accounting law requires",
  ),
  bulletItem("The Founding members list: until you opt out or are refunded"),
  bulletItem("Email: as long as the conversation needs it"),
  heading({ level: 2, text: "Your rights" }),
  paragraph(
    "You can ask to access, correct or delete your personal data, to restrict or object to how we use it, or to receive it in a portable format. Where we rely on consent, you can withdraw it at any time. Email ",
    mailto("hello@vexcms.dev"),
    " and we'll respond within one month. If you're in the EEA or the UK, you can also complain to your data protection authority.",
  ),
  heading({ level: 2, text: "Security" }),
  paragraph(
    "The site is served only over HTTPS, access to personal data is limited to the maintainers, and every provider above runs its own security safeguards.",
  ),
  heading({ level: 2, text: "Children" }),
  paragraph(
    "This site isn't directed at children under 16, and we don't knowingly collect their data.",
  ),
  heading({ level: 2, text: "Changes" }),
  paragraph(
    "We may update this notice. The date at the top shows the latest change, and changes apply from the moment they're posted.",
  ),
  heading({ level: 2, text: "Contact" }),
  paragraph("Questions about privacy or this notice: hello@vexcms.dev."),
];

/** Per-document outcome of a seed run, keyed by a stable natural label. */
export type SeedReport = {
  /** Documents that did not exist and were inserted. */
  created: string[];
  /** Documents that existed and were reconciled against this file. */
  patched: string[];
  /** Documents that existed and were left exactly as they were. */
  skipped: string[];
};

/** How `runSeed` treats a document that already exists. */
type SeedMode = "insert" | "patch";

/**
 * Builds the whole marketing site: the 7 theme presets ("Control × Ember" active
 * by default), site settings, a header, a footer, and the three pages, every
 * one assembled from block field data rather than bespoke JSX.
 *
 * Every document is located by a natural identifier — theme/header/footer name,
 * page slug, or the `siteSettings` singleton — never by id, so both modes are
 * safe to run repeatedly and neither can ever duplicate a row.
 *
 * `mode` decides what happens to a document that is already there:
 * - `"insert"` leaves it untouched. Correct for a fresh deployment, and the
 *   reason editing this file has no effect on one that is already seeded.
 * - `"patch"` reconciles it in place, so this file is the source of truth and
 *   content changes ship by re-running rather than by hand-editing documents.
 *   Patching overwrites editor changes to the fields seeded here, which is the
 *   point; it is not a merge.
 */
async function runSeed(ctx: MutationCtx, mode: SeedMode): Promise<SeedReport> {
  const created: string[] = [];
  const patched: string[] = [];
  const skipped: string[] = [];

  let activeThemeId: null | string = null;
  for (const preset of THEME_PRESETS) {
    const [existing] = await find({
      access: { bypass: true },
      collection: TABLE_SLUG_THEMES,
      ctx,
      withIndex: { name: "by_name", range: (q) => q.eq("name", preset.name) },
    });
    if (existing) {
      if (mode === "patch") {
        await update({
          access: { bypass: true },
          collection: TABLE_SLUG_THEMES,
          ctx,
          data: preset,
          id: existing._id,
        });
        patched.push(`theme:${preset.name}`);
      } else {
        skipped.push(`theme:${preset.name}`);
      }
      if (preset.name === "Control × Ember") {
        activeThemeId = existing._id;
      }
      continue;
    }
    const id = await create({ access: { bypass: true }, collection: TABLE_SLUG_THEMES, ctx, data: preset });
    created.push(`theme:${preset.name}`);
    if (preset.name === "Control × Ember") {
      activeThemeId = id;
    }
  }

  const existingSettings = await globals.get({
    ctx,
    slug: GLOBAL_SLUG_SITE_SETTINGS,
    access: { bypass: true },
  });
  const siteSettingsDoc = {
    name: "VexCMS",
    description:
      "Mission control for your content. VexCMS generates the Convex schema and types, and ships a real-time admin panel your whole team can use.",
    activeTheme: activeThemeId ? [activeThemeId] : [],
  };
  if (existingSettings && mode !== "patch") {
    skipped.push("siteSettings");
  } else {
    // `globals.upsert` merges field by field, so passing only the seeded keys
    // leaves `adminTheme` and every SEO field an editor had set untouched.
    await globals.upsert({
      ctx,
      slug: GLOBAL_SLUG_SITE_SETTINGS,
      data: siteSettingsDoc,
      access: { bypass: true },
    });
    if (existingSettings) {
      patched.push("siteSettings");
    } else {
      created.push("siteSettings");
    }
  }

  const [existingHeader] = await find({
    access: { bypass: true },
    collection: TABLE_SLUG_HEADERS,
    ctx,
    withIndex: { name: "by_name", range: (q) => q.eq("name", "Main Header") },
  });
  const headerDoc: WithoutSystemFields<Doc<typeof TABLE_SLUG_HEADERS>> = assignArrayItemIds({
    fields: headers.fields,
    data: {
      name: "Main Header",
      content: [
        {
          blockType: BLOCK_SLUG_HEADER,
          blockName: "Site Header",
          id: "main-header",
          logoText: "VexCMS",
          logoHref: "/",
          menuItems: [
            { label: "Features", href: "/features" },
            { label: "Roadmap", href: "/roadmap" },
            { label: "Docs", href: "https://docs.vexcms.dev" },
          ],
          actionButtons: [
            { label: "GitHub", href: "https://github.com/VexCMS/vex", variant: ["ghost"] },
            {
              label: "Get started",
              href: "https://docs.vexcms.dev/guides/quickstart/",
              variant: ["default"],
            },
          ],
        },
      ],
    },
  });
  if (existingHeader) {
    if (mode === "patch") {
      await update({ access: { bypass: true }, collection: TABLE_SLUG_HEADERS, ctx, data: headerDoc, id: existingHeader._id });
      patched.push("header");
    } else {
      skipped.push("header");
    }
  } else {
    await create({ access: { bypass: true }, collection: TABLE_SLUG_HEADERS, ctx, data: headerDoc });
    created.push("header");
  }

  const [existingFooter] = await find({
    access: { bypass: true },
    collection: TABLE_SLUG_FOOTERS,
    ctx,
    withIndex: { name: "by_name", range: (q) => q.eq("name", "Main Footer") },
  });
  const footerDoc: WithoutSystemFields<Doc<typeof TABLE_SLUG_FOOTERS>> = assignArrayItemIds({
    fields: footers.fields,
    data: {
      name: "Main Footer",
      content: [
        {
          blockType: BLOCK_SLUG_FOOTER,
          blockName: "Site Footer",
          id: "main-footer",
          logoText: "VexCMS",
          tagline: "Mission control for your content.",
          copyright: "VexCMS. Apache-2.0 licensed. Built on Convex.",
          links: [
            { label: "Features", href: "/features" },
            { label: "Roadmap", href: "/roadmap" },
            { label: "Docs", href: "https://docs.vexcms.dev" },
            { label: "Quickstart", href: "https://docs.vexcms.dev/guides/quickstart/" },
            { label: "Admin", href: "/admin" },
            { label: "Discussions", href: "https://github.com/VexCMS/vex/discussions" },
            { label: "Newsletter", href: "https://buttondown.com/vexcms" },
            { label: "Sponsor", href: "https://github.com/sponsors/ianyimi" },
            { label: "Buy Me a Coffee", href: "https://buymeacoffee.com/zaye" },
            { label: "Services", href: "/services" },
            { label: "Founding", href: "/founding" },
            { label: "Brand", href: "/brand" },
            { label: "npm", href: "https://www.npmjs.com/package/@vexcms/core" },
            { label: "Licence", href: "https://github.com/VexCMS/vex/blob/master/LICENSE" },
            { label: "Terms", href: "/terms" },
            { label: "Refunds", href: "/refunds" },
            { label: "Privacy", href: "/privacy" },
            { label: "Accessibility", href: "/accessibility" },
            { label: "Convex", href: "https://convex.dev" },
          ],
          socialLinks: [
            { platform: "GitHub", href: "https://github.com/VexCMS/vex", icon: "Github" },
            {
              platform: "GitHub Sponsors",
              href: "https://github.com/sponsors/ianyimi",
              icon: "Heart",
            },
          ],
          groups: [
            {
              title: "Product",
              links: [
                { label: "Features", href: "/features" },
                { label: "Roadmap", href: "/roadmap" },
                { label: "Docs", href: "https://docs.vexcms.dev" },
                { label: "Quickstart", href: "https://docs.vexcms.dev/guides/quickstart/" },
                { label: "Admin", href: "/admin" },
              ],
            },
            {
              title: "Community",
              links: [
                { label: "Discussions", href: "https://github.com/VexCMS/vex/discussions" },
                { label: "Newsletter", href: "https://buttondown.com/vexcms" },
                { label: "Sponsor", href: "https://github.com/sponsors/ianyimi" },
                { label: "Buy Me a Coffee", href: "https://buymeacoffee.com/zaye" },
              ],
            },
            {
              title: "Project",
              links: [
                { label: "Services", href: "/services" },
                { label: "Founding", href: "/founding" },
                { label: "Brand", href: "/brand" },
                { label: "npm", href: "https://www.npmjs.com/package/@vexcms/core" },
                { label: "Convex", href: "https://convex.dev" },
              ],
            },
            {
              title: "Legal",
              links: [
                { label: "Terms", href: "/terms" },
                { label: "Refunds", href: "/refunds" },
                { label: "Privacy", href: "/privacy" },
                { label: "Accessibility", href: "/accessibility" },
                { label: "Licence", href: "https://github.com/VexCMS/vex/blob/master/LICENSE" },
              ],
            },
          ],
        },
      ],
    },
  });
  if (existingFooter) {
    if (mode === "patch") {
      await update({ access: { bypass: true }, collection: TABLE_SLUG_FOOTERS, ctx, data: footerDoc, id: existingFooter._id });
      patched.push("footer");
    } else {
      skipped.push("footer");
    }
  } else {
    await create({ access: { bypass: true }, collection: TABLE_SLUG_FOOTERS, ctx, data: footerDoc });
    created.push("footer");
  }

  const [existingHome] = await find({
    access: { bypass: true },
    collection: TABLE_SLUG_PAGES,
    ctx,
    withIndex: { name: "by_slug", range: (q) => q.eq("slug", "home") },
  });
  /**
   * "Scaffold it and see." — one ordinary `cta` block, spread verbatim into
   * home, features and roadmap. No global block, no shared-CTA special case;
   * every page's `cta` entry is still its own document row,
   * just built from this const plus its own `id`.
   */
  const SCAFFOLD_CTA = {
    procLabel: "Launch sequence",
    channel: "CH 08",
    heading: "Scaffold it and see.",
    subheading: [
      paragraph(
        "One command gives you a Next.js app, a Convex deployment, auth, the admin panel, and a marketing site like this one. Seeded, editable, and yours. Or explore ",
        link({ url: "/admin", text: "/admin" }),
        " running this site. ",
        link({ url: "https://docs.convex.dev/realtime", text: "Why Convex →" }),
      ),
    ],
    actions: [
      { label: "Explore the admin", href: "/admin" },
      { label: "View on GitHub", href: "https://github.com/VexCMS/vex" },
    ],
    reelCaption:
      "The launch sequence: scaffold, develop, build pages, deploy the backend, deploy the site. Each step sits beside its command.",
    steps: [
      { label: "Scaffold", command: "pnpm create vexcms@alpha", output: "a Next.js app with Convex, Better Auth and the admin panel, wired" },
      { label: "Develop", command: "vex dev", output: "[vex] Watching 8 files for changes..." },
      { label: "Build pages", note: "open /admin → Pages and build yours from typed blocks" },
      { label: "Deploy the backend", command: "npx convex deploy", output: "your schema and functions are live on Convex" },
      { label: "Deploy the site", command: "npx vercel --prod", output: "your site is live on your domain, with the admin panel at /admin", note: "any Next.js host works; give it your CONVEX_DEPLOY_KEY" },
    ],
  } as const;

  const homePageDoc: WithoutSystemFields<Doc<typeof TABLE_SLUG_PAGES>> = assignArrayItemIds({
    fields: pages.fields,
    data: {
      title: "Home",
      slug: "home",
      // `pages` is versioned (`versions.drafts`): reads are published-only, so a
      // seeded row without this is invisible on the public site.
      blocks: [
        {
          blockType: BLOCK_SLUG_HOME_HERO,
          blockName: "Hero",
          id: "home-hero",
          procLabel: "Overview",
          pillText: "Public alpha — now on npm",
          pillHref: "https://www.npmjs.com/package/@vexcms/core",
          heading: "Mission control for your content.",
          lead: [
            paragraph(
              "Define your collections in TypeScript. Vex generates the Convex schema and collection types. The Local API in the core package keeps every read and write fully typed. You and your clients get a real-time admin panel. No API layer. No separate backend.",
            ),
          ],
          primaryCtaLabel: "Get started",
          primaryCtaHref: "https://docs.vexcms.dev/guides/quickstart/",
          secondaryCtaLabel: "View on GitHub",
          secondaryCtaHref: "https://github.com/VexCMS/vex",
          installCommand: "pnpm create vexcms@alpha",
          facts: [
            { value: "20", label: "field types" },
            { value: "8", label: "npm packages" },
            { value: "0", label: "separate backends" },
            { value: "Apache-2.0", label: "core licence" },
          ],
          demoCaption:
            "Demo: a Posts collection is written one field at a time, on a loop. After each save, vex dev regenerates the Convex schema and the admin form gains that field. It loops with a hold at the end; while it holds or is paused, the form is live and you can type into it. On wide screens the separators between panes resize them.",
          demoAdminTitle: "Post",
          demoAdminPreview: "Live preview",
          demoStatusIdle: "regenerated in 38 ms · 6 fields",
          demoStatusDone: "Every field is saved.",
          terminalChannel: "CH 04",
          readoutChannel: "CH 05",
        },
        {
          blockType: BLOCK_SLUG_CONFIG_LEDGER,
          blockName: "Config Ledger",
          id: "home-config-ledger",
          procLabel: "Your config",
          heading: "One config. Your entire backend.",
          lead: [
            paragraph(
              code({ text: "vex.config.ts" }),
              " is the only place you write your content model. Vex maintains the Convex tables, Zod validators, admin forms, and TypeScript types from your config.",
            ),
          ],
          caption:
            "A Convex query that calls the Local API, then its live result. An editor saves, and the new result is pushed to the page.",
          channelLocal: "CH 06",
          channelResult: "CH 07",
          moreLabel: "Explore Features",
          moreHref: "/features",
          rows: [
            {
              icon: ["Braces"],
              title: "The Local API",
              description: [
                paragraph(
                  code({ text: "find" }),
                  ", ",
                  code({ text: "get" }),
                  ", ",
                  code({ text: "create" }),
                  ", ",
                  code({ text: "update" }),
                  " and ",
                  code({ text: "remove" }),
                  ", created once in ",
                  code({ text: "src/vexcms/api.ts" }),
                  " with ",
                  code({ text: "vexServerApi()" }),
                  ", and called inside your own Convex functions.",
                ),
              ],
              code: "import { find } from \"~/vexcms/api\"\nawait find({ ctx, collection: \"posts\" })",
              linkLabel: "Local API docs",
              linkHref: "https://docs.vexcms.dev/guides/local-api/",
            },
            {
              icon: ["Blocks"],
              title: "Pages from typed blocks",
              description: [
                paragraph(
                  "A ",
                  code({ text: "blocks" }),
                  " field is a discriminated union: one config and one renderer per block.",
                ),
              ],
              code: "PageBlock = Hero | LiveDemo | FAQ | CTA",
            },
            {
              icon: ["KeyRound"],
              title: "An admin you can hand over",
              description: [paragraph("A route in your own app, behind your own auth.")],
              code: "app/(vexcms)/admin/[[...path]]/page.tsx",
            },
            {
              icon: ["GitBranch"],
              title: "Drafts & live preview",
              description: [paragraph("Publish promotes a draft. Autosave never touches what is live.")],
            },
          ],
        },
        {
          blockType: BLOCK_SLUG_CONVEX_BAND,
          blockName: "Convex Band",
          id: "home-convex-band",
          procLabel: "Under the hood",
          heading: "What your project gets from Convex",
          lead: [
            paragraph(
              "Vex is built for Convex and nothing else. Everything below comes from Convex, and your project gets it by default. See ",
              link({ url: "https://convex.dev", text: "convex.dev" }),
              " for more.",
            ),
          ],
          stateLabel: "on by default",
          moreLabel: "See everything Vex adds",
          moreHref: "/features",
          rows: [
            { title: "Scheduling & crons", description: [paragraph("Publish at a time, expire a banner, reindex overnight.")] },
            {
              title: "File storage",
              description: [
                paragraph("The media library is Convex storage behind an ", code({ text: "upload" }), " field."),
              ],
            },
            { title: "Full-text & vector search", description: [paragraph("Over your content, from the backend that stores it.")] },
            {
              title: "Components",
              description: [
                paragraph("Workflows, work pools and agents as drop-in building blocks, on the same backend."),
              ],
            },
            { title: "Security & compliance", description: [paragraph("Convex's security and compliance cover your content too.")] },
          ],
        },
        {
          blockType: BLOCK_SLUG_FAQ,
          blockName: "FAQ",
          id: "home-faq",
          procLabel: "Questions",
          heading: "Questions we keep getting.",
          supportLink: "https://github.com/VexCMS/vex/discussions",
          supportLabel: "Open a discussion →",
          items: [
            {
              question: "What is VexCMS?",
              answer: [
                paragraph(
                  "A headless content management system that runs inside your Convex backend. You define collections in TypeScript and write your own functions; Vex generates the schema and types and gives you and your team a real-time data management solution.",
                ),
              ],
            },
            {
              question: "How is this different from other headless CMS platforms?",
              answer: [
                paragraph(
                  "If you're building on Convex, every other option requires a separate backend to hold your content, forcing that content to give up Convex's real-time and scaling benefits. Vex keeps your content with your application data. Convex is the backend and your schema is code. Every read is a live subscription, not a request.",
                ),
              ],
            },
            {
              question: "Does it generate my queries?",
              answer: [
                paragraph(
                  "No. You write your own Convex functions and call the Local API inside them. The only time Vex shapes a result is access control: when it's enabled, a call returns only what the calling user is permitted to see.",
                ),
              ],
            },
            {
              question: "I already use Payload. Why would I switch?",
              answer: [
                paragraph(
                  "For Convex: a backend platform that scales with your users, with live queries and transactions and no server or cache to run. The familiar config is the footnote. Collections, globals, blocks and access rules carry over; see ",
                  link({ url: "/features#comparison", text: "the comparison" }),
                  " for more.",
                ),
              ],
            },
            {
              question: "Is it production ready?",
              answer: [
                paragraph(
                  "Not yet, but close. Lifecycle hooks with server-side validation, live preview, versioning and drafts, the richtext, json, email and textarea fields, the edit- and list-view overhauls and the responsive pass have all landed. ",
                  link({ url: "/roadmap", text: "Roadmap" }),
                ),
              ],
            },
            {
              question: "Which frameworks does it support?",
              answer: [
                paragraph(
                  "The data layer works with any Convex client. The admin panel is Next.js today, through ",
                  code({ text: "@vexcms/next" }),
                  " and ",
                  code({ text: "@vexcms/react" }),
                  ". A TanStack Start adapter is on the roadmap. Vote for it in ",
                  link({
                    url: "https://github.com/VexCMS/vex/discussions/97",
                    text: "the feature discussion",
                  }),
                  " to move it up the list.",
                ),
              ],
            },
            {
              question: "Who builds VexCMS?",
              answer: [
                paragraph(
                  "Vex is built and maintained by one developer, @ianyimi, in their free time. New issues are triaged within a week. Sponsorship buys more of that time, going to bug fixes first and then the roadmap.",
                ),
              ],
            },
          ],
        },
        {
          blockType: BLOCK_SLUG_CTA,
          blockName: "CTA",
          id: "home-cta",
          ...SCAFFOLD_CTA,
        },
      ],
    },
  });
  if (existingHome) {
    if (mode === "patch") {
      await update({ access: { bypass: true }, collection: TABLE_SLUG_PAGES, ctx, data: homePageDoc, id: existingHome._id });
      patched.push("page:home");
    } else {
      skipped.push("page:home");
    }
  } else {
    await create({ access: { bypass: true }, collection: TABLE_SLUG_PAGES, ctx, data: homePageDoc, status: "published" });
    created.push("page:home");
  }

  const [existingFeatures] = await find({
    access: { bypass: true },
    collection: TABLE_SLUG_PAGES,
    ctx,
    withIndex: { name: "by_slug", range: (q) => q.eq("slug", "features") },
  });
  const featuresPageDoc: WithoutSystemFields<Doc<typeof TABLE_SLUG_PAGES>> = assignArrayItemIds({
    fields: pages.fields,
    data: {
      title: "Features",
      slug: "features",
      // `pages` is versioned (`versions.drafts`): reads are published-only, so a
      // seeded row without this is invisible on the public site.
      blocks: [
        {
          blockType: BLOCK_SLUG_PAGE_HERO,
          blockName: "Page Hero",
          id: "features-hero",
          procLabel: "Features",
          heading: "Everything you get from one config.",
          lead: [
            paragraph(
              "The Convex tables, the collection types, the Zod validators, the admin forms, the access rules, and the Local API that enforces them. Written once, in TypeScript.",
            ),
          ],
          primaryCtaLabel: "Get started",
          primaryCtaHref: "https://docs.vexcms.dev/guides/quickstart/",
          secondaryCtaLabel: "Read the docs",
          secondaryCtaHref: "https://docs.vexcms.dev/",
        },
        {
          blockType: BLOCK_SLUG_FIELD_EXPLORER,
          blockName: "Field Explorer",
          id: "features-field-explorer",
          procLabel: "Field types",
          heading: "Twenty field types, one helper each.",
          lead: [paragraph("Pick a type to see the config you write and the admin field it renders.")],
          footnote: [
            paragraph(
              "Plus tabs, collapsible, row and ui layout fields, and admin.condition for fields that come and go.",
            ),
          ],
          resetLabel: "Reset",
          tryNote: "Try it. Nothing here is saved.",
          types: [
            "text",
            "textarea",
            "number",
            "checkbox",
            "select",
            "date",
            "url",
            "email",
            "color",
            "upload",
            "relationship",
            "group",
            "array",
            "blocks",
            "richtext",
            "json",
            "keyValue",
            "bytes",
            "variant",
            "commitTs",
          ],
        },
        {
          blockType: BLOCK_SLUG_LIVE_DEMO,
          blockName: "Live Demo",
          id: "features-live-demo",
          procLabel: "Build tools for your clients",
          heading: "A panel you can hand to clients.",
          lead: [
            paragraph(
              "The admin panel is a route in your own Next.js app, behind your own auth, on your own domain. Add a field and the form updates with no UI work.",
            ),
          ],
          channel: "CH 03",
          bullets: [
            {
              icon: ["Activity"],
              label: "Live lists",
              text: [paragraph("Every list view is a Convex subscription; rows and totals update while you watch.")],
            },
            {
              icon: ["Users"],
              label: "Roles",
              text: [paragraph("Decide what each person can see and change, down to the field.")],
            },
            {
              icon: ["Palette"],
              label: "Themes",
              text: [paragraph("Themes live in Convex, so you can rebrand from the UI.")],
            },
            {
              icon: ["Route"],
              label: "Your routes",
              text: [paragraph("Mounted from a page and a layout in your app.")],
              proof: "app/(vexcms)/admin/layout.tsx\napp/(vexcms)/admin/[[...path]]/page.tsx",
            },
          ],
        },
        {
          blockType: BLOCK_SLUG_INCLUDED_LEDGER,
          blockName: "Included Ledger",
          id: "features-included-ledger",
          procLabel: "Ready today",
          heading: "What's included today",
          lead: [
            paragraph(
              "Everything below is shipped in the published packages and running in this site's admin panel. Anything still in progress lives on the roadmap.",
            ),
          ],
          moreLabel: "Explore Roadmap",
          moreHref: "/roadmap",
          stateLabel: "shipped",
          groups: [
            {
              channel: "SYS 01",
              title: "Content model",
              rows: [
                {
                  title: "Schema & type generation",
                  description: [
                    paragraph(
                      code({ text: "vex generate" }),
                      " and ",
                      code({ text: "vex dev" }),
                      " write ",
                      code({ text: "convex/vex.schema.ts" }),
                      ", your collection types and Zod validators from ",
                      code({ text: "defineCollection" }),
                      ".",
                    ),
                  ],
                },
                {
                  title: "Globals",
                  description: [
                    paragraph(
                      code({ text: "defineGlobal" }),
                      " singletons for site settings, headers, and footers. They use the same fields, forms, and access rules as a collection.",
                    ),
                  ],
                },
                {
                  title: "Lifecycle hooks",
                  description: [
                    paragraph(
                      code({ text: "beforeChange" }),
                      " and ",
                      code({ text: "afterChange" }),
                      ", plus an async ",
                      code({ text: "validate()" }),
                      " typed to your data model.",
                    ),
                  ],
                },
              ],
            },
            {
              channel: "SYS 02",
              title: "Admin",
              rows: [
                {
                  title: "Media library",
                  description: [
                    paragraph("A searchable, paginated picker over Convex file storage, anywhere a document takes an image."),
                  ],
                },
                {
                  title: "Themes in Convex",
                  description: [
                    paragraph("32 shadcn tokens per mode, stored as OKLCH and applied on first paint. Every open tab follows."),
                  ],
                },
                {
                  title: "Versioning & drafts",
                  description: [
                    paragraph("Reads return the published document; prior versions restore from the edit view."),
                  ],
                },
              ],
            },
            {
              channel: "SYS 03",
              title: "Delivery",
              rows: [
                {
                  title: "SEO & prerendering",
                  description: [
                    paragraph(
                      code({ text: "vexMetadata" }),
                      ", ",
                      code({ text: "vexStaticParams" }),
                      ", ",
                      code({ text: "createVexSitemap" }),
                      " and ",
                      code({ text: "createVexRobots" }),
                      " for the public side.",
                    ),
                  ],
                },
                {
                  title: "Purge on save",
                  description: [
                    paragraph("A revalidate route drops the cached page when an editor hits save."),
                  ],
                },
                {
                  title: "A test kit",
                  description: [
                    paragraph(
                      code({ text: "@vexcms/react/testing" }),
                      " exports the suites we run against every field input.",
                    ),
                  ],
                },
              ],
            },
          ],
        },
        {
          blockType: BLOCK_SLUG_CODEGEN_SHOWCASE,
          blockName: "Codegen Showcase",
          id: "features-codegen-showcase",
          procLabel: "Codegen",
          heading: "A collection and the schema it generates",
          lead: [
            paragraph(
              "Add fields to a collection and save. ",
              code({ text: "vex dev" }),
              " writes the columns, and an index when a field names one.",
            ),
          ],
          caption:
            "Two fields are added to a testimonials collection. After each save, vex dev rewrites the Convex table: a new column, and an index for the indexed field.",
          configChannel: "CH 04",
          schemaChannel: "CH 05",
          terminalChannel: "CH 06",
        },
        {
          blockType: BLOCK_SLUG_ACCESS_SPLIT,
          blockName: "Access Split",
          id: "features-access-split",
          procLabel: "Access control",
          heading: "Every call returns only what the caller may see.",
          lead: [
            paragraph(
              "Access rules live in your config. The Local API enforces them on every ",
              code({ text: "find" }),
              ", ",
              code({ text: "get" }),
              ", ",
              code({ text: "create" }),
              ", ",
              code({ text: "update" }),
              " and ",
              code({ text: "remove" }),
              ". Where a rule names an index range, the narrowing happens inside Convex too.",
            ),
          ],
          channel: "CH 07",
          checklist: [
            { icon: ["Layers"], title: "Granular", description: [paragraph("Per collection, operation, document and field.")] },
            {
              icon: ["ShieldX"],
              title: "Deny by default",
              description: [paragraph(code({ text: '"*": false' }), " until a rule grants access.")],
            },
            {
              icon: ["UserRound"],
              title: "Anonymous role",
              description: [paragraph(code({ text: "anonRole" }), " lets public pages read without a session.")],
            },
            {
              icon: ["Eye"],
              title: "Read-only admin",
              description: [
                paragraph(
                  code({ text: "adminPanel: { access: true }" }),
                  " lets a visitor browse the admin read-only, which is how this site's Admin button works.",
                ),
              ],
            },
          ],
        },
        {
          blockType: BLOCK_SLUG_COMPARISON,
          blockName: "Comparison",
          id: "features-comparison",
          procLabel: "Coming from Payload",
          heading: "A Payload-level DX",
          subheading: "Your content modelling carries over. What changes is the layer underneath.",
          fromLabel: "Payload",
          toLabel: "Vex",
          rows: [
            {
              from: "CollectionConfig · GlobalConfig",
              to: "defineCollection · defineGlobal",
              note: [paragraph("Same shapes, typed field helpers.")],
            },
            {
              from: "Blocks field",
              to: "blocks",
              note: [paragraph("A typed discriminated union; one renderer per block.")],
            },
            {
              from: "Access functions",
              to: "Access rules",
              note: [paragraph("Enforced by the Local API on every call.")],
            },
            {
              from: "Upload collections",
              to: "upload field",
              note: [paragraph("Over Convex file storage, with a searchable picker.")],
            },
            {
              from: "Auth collection",
              to: "Better Auth",
              note: [paragraph("Email, password, OAuth; orgs and API keys as plugins.")],
            },
            {
              from: "Database adapter",
              to: "None",
              note: [paragraph("Convex is the backend, the adapter and the cache.")],
            },
            {
              from: "Local API · payload.find()",
              to: "Local API · find · get · create · update · remove",
              note: [
                paragraph(
                  "Created once in ",
                  code({ text: "src/vexcms/api.ts" }),
                  " with ",
                  code({ text: "vexServerApi()" }),
                  ", called inside your own Convex functions.",
                ),
              ],
            },
            {
              from: "beforeChange · afterChange",
              to: "Same hook names",
              note: [paragraph("Plus an async ", code({ text: "validate()" }), " with a typed ctx.")],
            },
          ],
        },
        {
          blockType: BLOCK_SLUG_CTA,
          blockName: "CTA",
          id: "features-cta",
          ...SCAFFOLD_CTA,
        },
      ],
    },
  });
  if (existingFeatures) {
    if (mode === "patch") {
      await update({ access: { bypass: true }, collection: TABLE_SLUG_PAGES, ctx, data: featuresPageDoc, id: existingFeatures._id });
      patched.push("page:features");
    } else {
      skipped.push("page:features");
    }
  } else {
    await create({ access: { bypass: true }, collection: TABLE_SLUG_PAGES, ctx, data: featuresPageDoc, status: "published" });
    created.push("page:features");
  }

  const [existingRoadmapPage] = await find({
    access: { bypass: true },
    collection: TABLE_SLUG_PAGES,
    ctx,
    withIndex: { name: "by_slug", range: (q) => q.eq("slug", "roadmap") },
  });
  const roadmapPageDoc: WithoutSystemFields<Doc<typeof TABLE_SLUG_PAGES>> = assignArrayItemIds({
    fields: pages.fields,
    data: {
      title: "Roadmap",
      slug: "roadmap",
      // `pages` is versioned (`versions.drafts`): reads are published-only, so a
      // seeded row without this is invisible on the public site.
      blocks: [
        {
          blockType: BLOCK_SLUG_PAGE_HERO,
          blockName: "Page Hero",
          id: "roadmap-hero",
          procLabel: "Roadmap",
          heading: "What's shipped, and what's coming",
          lead: [
            paragraph("Vex is in public alpha, built in the open. This page is edited in the admin panel."),
          ],
          statusChip: "Live · edited in the admin panel {updatedAt}",
        },
        {
          blockType: BLOCK_SLUG_ROADMAP_STATS,
          blockName: "Roadmap Stats",
          id: "roadmap-stats",
          procLabel: "By the numbers",
          items: [
            {
              value: "20",
              label: "field types",
              note: "From text and select to blocks, relationships and richtext",
            },
            {
              value: "8",
              label: "packages",
              note: "core · react · next · cli · better-auth · file-storage-convex · richtext-plate · create-vexcms",
              monoNote: true,
            },
            {
              value: "0.1.0-alpha",
              label: "on npm today",
              note: "0.1.0 tags when the launch checklist is done",
            },
          ],
        },
        {
          blockType: BLOCK_SLUG_ROADMAP,
          blockName: "Roadmap",
          id: "roadmap-roadmap",
          procLabel: "Shipped & planned",
          shippedStateLabel: "shipped",
          heading: "Roadmap",
          subheading:
            "Shipped means it’s in the published packages and running on this site. Phases 1–4 ship in order after 0.1.0. Your votes shape what comes after, and it’s an intention, not a promise.",
          filterNote: "Your votes shape what comes after",
          plannedHeading: "Next, in order",
          laterHeading: "Later, in no particular order",
          shippedHeading: "Shipped",
          voteLabel: "Vote in GitHub Discussions",
          voteHref: "https://github.com/VexCMS/vex/discussions/97",
          items: [
            {
              feature: "20 field types",
              summary: "text to commitTs, blocks and richtext included",
              description:
                "text, number, checkbox, select, date, url, email, textarea, json, relationship, upload, array, group, blocks, color, richtext, keyValue, bytes, variant, and commitTs.",
              status: ["shipped"],
            },
            {
              feature: "Schema & type codegen",
              summary: "No hand-written schema.ts to drift",
              description:
                "vex dev and vex generate write your Convex schema, TypeScript types, and Zod validators from defineCollection.",
              status: ["shipped"],
            },
            {
              feature: "Real-time admin panel",
              summary: "Live totals and bulk operations",
              description:
                "A data table with pagination, live totals, and bulk operations. Every list view is a Convex subscription.",
              status: ["shipped"],
            },
            {
              feature: "Globals",
              summary: "Singletons for settings, headers, footers",
              description: "defineGlobal singletons for site settings, headers, footers, and anything else there is exactly one of.",
              status: ["shipped"],
            },
            {
              feature: "Media library",
              summary: "Searchable, paginated picker",
              description: "A Convex file storage adapter with a searchable, paginated picker built into every upload field.",
              status: ["shipped"],
            },
            {
              feature: "Document & field-level RBAC",
              summary: "Compiles to withIndex ranges",
              description:
                "Rules per collection, operation, document, and field. Per-call overrides and an anonRole fallback are built in.",
              status: ["shipped"],
            },
            {
              feature: "Custom theme system",
              summary: "32 tokens per mode, live in every tab",
              description:
                "Themes in the database with 32 shadcn tokens per mode, stored as OKLCH and applied on first paint.",
              status: ["shipped"],
            },
            {
              feature: "Better Auth integration",
              summary: "Email, password, OAuth; orgs and API keys",
              description: "Email, password, and OAuth out of the box, with organisations and API keys available as plugins.",
              status: ["shipped"],
            },
            {
              feature: "SEO, prerendering & revalidation",
              summary: "Purges the cached page on save",
              description:
                "vexMetadata, vexStaticParams, createVexSitemap, and createVexRobots, plus a revalidate route that purges the cached page.",
              status: ["shipped"],
            },
            {
              feature: "CLI & scaffolder",
              summary: "vex dev, vex generate, create-vexcms",
              description: "vex dev, vex generate, and create-vexcms. The scaffolder offers a bare project or a full marketing-site template.",
              status: ["shipped"],
            },
            {
              feature: "Data-table integrity & config honesty",
              summary: "Every admin.view key has a consumer",
              description: "Every key under admin.view has a consumer. No documented flag does nothing.",
              status: ["shipped"],
            },
            {
              feature: "Public API honesty pass",
              summary: "Nothing exported lies about what it does",
              description: "Every documented flag has a consumer, and every consumer is documented.",
              status: ["shipped"],
            },
            {
              feature: "Lifecycle hooks & validation",
              summary: "Enforced through the Local API too",
              description:
                "beforeChange and afterChange, plus an async validate() typed to your data model. min and max are enforced through the Local API, not only in the admin form.",
              status: ["shipped"],
            },
            {
              feature: "Live preview",
              summary: "Unsaved changes stream onto your real page",
              description: "Unsaved form state, streamed onto your real route, so the preview is your production page.",
              status: ["shipped"],
            },
            {
              feature: "Versioning & drafts",
              summary: "Autosave never touches what is live",
              description: "A draft and publish workflow. Autosave never touches what is live. Prior versions are restorable from the edit view.",
              status: ["shipped"],
            },
            {
              feature: "Richtext field",
              summary: "Plate.js editor and renderer",
              description:
                "A richtext() field in core, wired to the Plate.js editor and renderer from @vexcms/richtext-plate, with inline images.",
              status: ["shipped"],
            },
            {
              feature: "Field input consistency pass",
              summary: "Empty, loading, error, read-only",
              description: "Every input has correct empty, loading, error, and read-only states, the relationship field included.",
              status: ["shipped"],
            },
            {
              feature: "Edit-view overhaul",
              summary: "Unsaved-changes guard, duplicate",
              description: "An unsaved-changes guard, so a misclick cannot cost you work. Duplicate for documents and for blocks.",
              status: ["shipped"],
            },
            {
              feature: "List-view overhaul",
              summary: "Search, sort, columns, saved views",
              description: "Per-collection search, sortable columns, column visibility, page-size control, and saved views.",
              status: ["shipped"],
            },
            {
              feature: "Responsive & mobile pass",
              summary: "Seven widths, 375 to 1536",
              description: "Every admin and marketing surface audited at seven widths, from 375 to 1536.",
              status: ["shipped"],
            },
            {
              feature: "JSON, email & textarea fields",
              summary: "CodeMirror-backed json()",
              description: "Three simple fields: email() with format validation, textarea() with a character counter, and json() backed by a CodeMirror editor.",
              status: ["shipped"],
            },
            {
              feature: "Conditional, tabs & layout fields",
              summary: "Same rules on client and server",
              description:
                "admin.condition shows or hides any field, enforced identically on client and server. tabs, collapsible, row, and ui organize and extend the edit form.",
              status: ["shipped"],
            },
            {
              feature: "Input masks & extension points",
              summary: "Project-wide mask defaults",
              description: "admin.mask on text/email/number/url with project-wide fields.inputMasks defaults, plus block/array action-menu contributions.",
              status: ["shipped"],
            },
            {
              feature: "Block clipboard",
              summary: "Copy blocks across documents",
              description: "Copy and paste blocks across fields, documents, and collections from a localStorage clipboard.",
              status: ["shipped"],
            },
            {
              feature: "Stale-write guard",
              summary: "A conflicting save is rejected and the field named",
              description: "When two editors change the same field, the second save is rejected instead of silently overwriting the first.",
              status: ["shipped"],
            },
            {
              feature: "vex init",
              phase: ["1"],
              description: "One command adds VexCMS to an existing Next.js + Convex app. It never changes your existing Convex tables.",
              status: ["planned"],
            },
            {
              feature: "Plugin launch",
              phase: ["2"],
              description:
                "The extension points 0.1.0 ships become a supported plugin API for collections, fields, hooks, access rules and admin views. It launches with a plugin marketplace and a free agent plugin.",
              status: ["planned"],
            },
            {
              feature: "Form builder, SEO fields and localization",
              phase: ["3"],
              description:
                "Forms for site visitors with generated validation and stored submissions; meta title, description, Open Graph image, canonical URL and redirects; per-field locale values with locale-aware drafts.",
              status: ["planned"],
            },
            {
              feature: "Brownfield adoption",
              phase: ["4"],
              description: "Add VexCMS to an existing Convex app table by table, without migrating the data it already holds.",
              linkLabel: "Adoption guide",
              linkHref: "https://docs.vexcms.dev/guides/adopt-existing-tables/",
              status: ["planned"],
            },
            {
              feature: "Scheduled publishing",
              description: "Publish and unpublish at a set time, on Convex's scheduler.",
              status: ["planned"],
            },
            {
              feature: "TanStack Start adapter",
              description: "The admin panel and the caching helpers on a second framework.",
              status: ["planned"],
            },
            {
              feature: "Outbound webhooks",
              description: "Notify other services when content changes.",
              status: ["planned"],
            },
            {
              feature: "API keys and team management",
              description: "Invite people, assign roles, and issue scoped keys for reading content from outside.",
              status: ["planned"],
            },
          ],
        },
        {
          blockType: BLOCK_SLUG_CTA,
          blockName: "CTA",
          id: "roadmap-cta",
          ...SCAFFOLD_CTA,
        },
      ],
    },
  });
  if (existingRoadmapPage) {
    if (mode === "patch") {
      await update({ access: { bypass: true }, collection: TABLE_SLUG_PAGES, ctx, data: roadmapPageDoc, id: existingRoadmapPage._id });
      patched.push("page:roadmap");
    } else {
      skipped.push("page:roadmap");
    }
  } else {
    await create({ access: { bypass: true }, collection: TABLE_SLUG_PAGES, ctx, data: roadmapPageDoc, status: "published" });
    created.push("page:roadmap");
  }

  const [existingBrandPage] = await find({
    access: { bypass: true },
    collection: TABLE_SLUG_PAGES,
    ctx,
    withIndex: { name: "by_slug", range: (q) => q.eq("slug", "brand") },
  });
  const brandPageDoc: WithoutSystemFields<Doc<typeof TABLE_SLUG_PAGES>> = assignArrayItemIds({
    fields: pages.fields,
    data: {
      title: "Brand",
      slug: "brand",
      blocks: [
        {
          blockType: BLOCK_SLUG_PAGE_HERO,
          blockName: "Page Hero",
          id: "brand-hero",
          procLabel: "Brand",
          heading: "Logos, wordmark, and brand assets.",
          lead: [
            paragraph(
              "The VexCMS wordmark and mark, in light and dark, plus 1024px PNG exports. Use them unmodified. Don't recolor, stretch, or add effects.",
            ),
          ],
        },
        {
          blockType: BLOCK_SLUG_CTA,
          blockName: "Call to Action",
          id: "brand-downloads",
          heading: "Download",
          subheading: [paragraph("SVG for print and the web, PNG for everything else.")],
          actions: [
            { label: "Download all, ZIP", href: "/brand/vexcms-brand-kit.zip" },
            { label: "Logo (light), SVG", href: "/brand/vexcms-logo-light.svg" },
            { label: "Logo (dark), SVG", href: "/brand/vexcms-logo-dark.svg" },
            { label: "Mark only, SVG", href: "/brand/vexcms-mark.svg" },
            { label: "Key, SVG", href: "/brand/vexcms-key.svg" },
            { label: "Logo (light), PNG", href: "/brand/vexcms-logo-light.png" },
            { label: "Logo (dark), PNG", href: "/brand/vexcms-logo-dark.png" },
            { label: "Mark only, PNG", href: "/brand/vexcms-mark.png" },
            { label: "Mark only, 240px PNG", href: "/brand/vexcms-mark-240.png" },
            { label: "Key, PNG", href: "/brand/vexcms-key.png" },
          ],
        },
      ],
    },
  });
  if (existingBrandPage) {
    if (mode === "patch") {
      await update({ access: { bypass: true }, collection: TABLE_SLUG_PAGES, ctx, data: brandPageDoc, id: existingBrandPage._id });
      patched.push("page:brand");
    } else {
      skipped.push("page:brand");
    }
  } else {
    await create({ access: { bypass: true }, collection: TABLE_SLUG_PAGES, ctx, data: brandPageDoc, status: "published" });
    created.push("page:brand");
  }

  const [existingAccessibilityPage] = await find({
    access: { bypass: true },
    collection: TABLE_SLUG_PAGES,
    ctx,
    withIndex: { name: "by_slug", range: (q) => q.eq("slug", "accessibility") },
  });
  const accessibilityPageDoc: WithoutSystemFields<Doc<typeof TABLE_SLUG_PAGES>> =
    assignArrayItemIds({
      fields: pages.fields,
      data: {
        title: "Accessibility",
        slug: "accessibility",
        blocks: [
          {
            blockType: BLOCK_SLUG_PAGE_HERO,
            blockName: "Page Hero",
            id: "accessibility-hero",
            procLabel: "Accessibility",
            heading: "WCAG 2.2 A",
            lead: [
              paragraph(
                "This page states our conformance target, how we test it, and every known gap on this site.",
              ),
            ],
          },
          {
            blockType: BLOCK_SLUG_FAQ,
            blockName: "FAQ",
            id: "accessibility-faq",
            heading: "Accessibility FAQ",
            procLabel: "Questions",
            joinPrevious: false,
            supportLink: "",
            items: [
              {
                question: "What's the conformance target?",
                answer: [
                  paragraph(
                    "WCAG 2.2 Level AA in full — every Level A and AA success criterion — plus 2.4.13 Focus Appearance, which is normally a Level AAA criterion. We hold the focus indicator to that AAA bar everywhere on this site.",
                  ),
                ],
              },
              {
                question: "How is this tested?",
                answer: [
                  paragraph(
                    "Automated: axe-core 4.14 (via Playwright, tagged for WCAG 2.2 A/AA), the Nu Html Checker, Lighthouse CI's accessibility category, and eslint-plugin-jsx-a11y. We also ran a full keyboard-only sweep of every page. A VoiceOver and 200%-zoom/reflow pass hasn't run yet; this statement will be updated once it has, with no date promised.",
                  ),
                ],
              },
              {
                question: "When was this last tested?",
                answer: [paragraph("2026-11-08.")],
              },
              {
                question: "What doesn't conform yet?",
                answer: [
                  paragraph(
                    "One: selecting, resizing, or choosing a table size in the richtext editor's image and table tools needs a pointer — there's no keyboard equivalent yet (WCAG 2.1.1 Keyboard, 2.5.7 Dragging Movements). Every other issue found during testing has been fixed.",
                  ),
                ],
              },
              {
                question: "Who do I contact about this?",
                answer: [
                  paragraph("Questions about accessibility or this page: ", mailto("hello@vexcms.dev"), "."),
                ],
              },
            ],
          },
        ],
      },
    });
  if (existingAccessibilityPage) {
    if (mode === "patch") {
      await update({ access: { bypass: true }, collection: TABLE_SLUG_PAGES, ctx, data: accessibilityPageDoc, id: existingAccessibilityPage._id });
      patched.push("page:accessibility");
    } else {
      skipped.push("page:accessibility");
    }
  } else {
    await create({ access: { bypass: true }, collection: TABLE_SLUG_PAGES, ctx, data: accessibilityPageDoc, status: "published" });
    created.push("page:accessibility");
  }

  const [existingFoundingPage] = await find({
    access: { bypass: true },
    collection: TABLE_SLUG_PAGES,
    ctx,
    withIndex: { name: "by_slug", range: (q) => q.eq("slug", "founding") },
  });
  const foundingPageDoc: WithoutSystemFields<Doc<typeof TABLE_SLUG_PAGES>> = assignArrayItemIds({
    fields: pages.fields,
    data: {
      title: "Founding members",
      slug: "founding",
      blocks: [
        {
          blockType: BLOCK_SLUG_PAGE_HERO,
          blockName: "Page Hero",
          id: "founding-hero",
          procLabel: "Founding members",
          heading: "Back the project.",
          lead: [
            paragraph(
              "Vex is built and maintained by one developer. Founding membership is the way to back that work directly today.",
            ),
          ],
        },
        {
          blockType: BLOCK_SLUG_FOUNDING_CHECKOUT,
          blockName: "Founding checkout",
          id: "founding-checkout",
          joinPrevious: false,
          procLabel: "Founding member",
          channel: "CH 09",
          // LAWYER REVIEW: what founding membership sells
          subheading:
            "Priority on your bug reports until Pro launches, extra weight on your roadmap votes, and Pro free for your own projects when it launches.",
          price: "$795",
          priceNote: "one time",
          seatsLabel: "{taken} of {total} founding seats taken",
          buttonLabel: "Back as a founding member — $795",
          note: "One-time payment. Paddle, our merchant of record, runs the checkout and emails your receipt.",
          soldOutLabel:
            "Every founding seat is taken. Thank you to everyone who backed the project.",
          unavailableLabel: "The founding checkout isn't open yet.",
          errorLabel: "The checkout couldn't open. Please try again, or email business@vexcms.dev.",
          githubUsernameLabel: "GitHub username (optional)",
          githubUsernameHint:
            "So we can recognise your bug reports and count your roadmap votes as extra.",
          githubUsernameError: "That isn't a valid GitHub username.",
          consentLabel: "List me as a founding member in the VexCMS README.",
          displayNameLabel: "Display name (not your billing name)",
          successHeading: "Thank you for backing VexCMS",
          successBody:
            "Paddle has emailed your receipt. You can ask for a refund within 14 days, no questions asked.",
          optInHeading: "Your founding details",
          optInBody:
            "Add your GitHub username so your bug reports get priority and your roadmap votes carry extra weight, and choose whether to be listed in the README. Both are optional; opt out of the listing any time by emailing business@vexcms.dev.",
          optInButtonLabel: "Save",
          savedBody: "Saved. Thanks!",
          githubSavedLabel: "Bug reports from @{username} get priority.",
          pendingLabel: "Confirming purchase…",
          listedBody: "You're on the list. Your name appears at the next README update.",
          overCapBody:
            "The last founding seat sold just before your payment went through, so we've refunded it in full. Paddle emails you when the refund is processed.",
          signInButtonLabel: "Back the project",
          signInNote:
            "Founding membership belongs to your vexcms.dev account. Sign in or create one.",
          githubFromAccountHint: "From your GitHub sign-in.",
          memberActiveLabel: "You're a founding member. Thank you.",
          memberDisputedLabel: "Your payment is under review, so your listing is hidden for now.",
          memberSaveLabel: "Save",
          listingRemoveLabel: "Remove me from the list",
          items: [
            {
              question: "Do I need an account?",
              answer: [
                paragraph(
                  "Yes. Founding membership belongs to your vexcms.dev account, so you sign in or create one before paying. Sign in with GitHub and your username is filled in for you.",
                ),
              ],
            },
            {
              question: "What do I get?",
              // LAWYER REVIEW: what founding membership sells
              answer: [
                paragraph(
                  "Until Pro launches, priority on your own bug reports: open them on GitHub as usual and we triage and fix them before others. Feature requests aren't bugs and get no priority — instead, your votes on roadmap and feature-request discussions carry extra weight, for as long as we hold those votes.",
                ),
                paragraph(
                  "Both work through your GitHub username: sign in with GitHub, or enter it before paying. When Pro launches, bug-report priority ends, your extra vote weight stays, and you get Pro free for your own projects.",
                ),
                paragraph("Founding member — $795, one time."),
                paragraph(
                  "Prices go up as the project reaches milestones. Limited to the first 30 founding seats.",
                ),
              ],
            },
            {
              question: "What else comes with it?",
              // LAWYER REVIEW: goodwill Pro licence, not part of the purchase
              answer: [
                paragraph(
                  "Early access to Pro betas as they're built, and your name in the Founding members list in the VexCMS README if you opt in.",
                ),
                paragraph(
                  "When Pro launches (planned for 2027), founding members get a free Pro licence for their own projects, as a thank-you on top of what you pay for. It doesn't cover client work under the Agency tier or an enterprise contract — those are priced and handled separately.",
                ),
              ],
            },
            {
              question: "What are the terms?",
              // LAWYER REVIEW: back the project, not an investment
              answer: [
                bulletItem(
                  "This is a one-time payment. You never pay for founding membership again.",
                ),
                bulletItem("Refund within 14 days of purchase, no questions asked."),
                bulletItem(
                  "Our order process is conducted by our online reseller Paddle.com. Paddle.com is the merchant of record for all our orders and provides all customer service inquiries. Paddle's buyer terms (and its own 14-day refund right) apply to your purchase.",
                ),
                bulletItem(
                  "This is not an investment. There's no profit share, no equity, no return beyond founding membership itself — you're backing a project you want to see built, the way you'd back a creator's work anywhere else.",
                ),
                paragraph(
                  "The full ",
                  link({ url: "/terms", text: "terms" }),
                  " and ",
                  link({ url: "/refunds", text: "refund policy" }),
                  " apply.",
                ),
              ],
            },
            {
              question: "Will my name be listed?",
              // LAWYER REVIEW: listing consent
              answer: [
                paragraph(
                  "Only if you say yes. Tick the box above the button before paying and choose a display name — never your billing name — for the Founding members list in the VexCMS README. Change your mind any time: email ",
                  mailto("business@vexcms.dev"),
                  " and the name comes off at the next README update. A refund removes it too.",
                ),
              ],
            },
            {
              question: "Who do I contact?",
              answer: [
                paragraph(
                  "Questions about founding membership: ",
                  mailto("business@vexcms.dev"),
                  ".",
                ),
              ],
            },
          ],
        },
      ],
    },
  });
  if (existingFoundingPage) {
    if (mode === "patch") {
      await update({ access: { bypass: true }, collection: TABLE_SLUG_PAGES, ctx, data: foundingPageDoc, id: existingFoundingPage._id });
      patched.push("page:founding");
    } else {
      skipped.push("page:founding");
    }
  } else {
    await create({ access: { bypass: true }, collection: TABLE_SLUG_PAGES, ctx, data: foundingPageDoc, status: "published" });
    created.push("page:founding");
  }

  const [existingServicesPage] = await find({
    access: { bypass: true },
    collection: TABLE_SLUG_PAGES,
    ctx,
    withIndex: { name: "by_slug", range: (q) => q.eq("slug", "services") },
  });
  const servicesPageDoc: WithoutSystemFields<Doc<typeof TABLE_SLUG_PAGES>> = assignArrayItemIds({
    fields: pages.fields,
    data: {
      title: "Services",
      slug: "services",
      blocks: [
        {
          blockType: BLOCK_SLUG_PAGE_HERO,
          blockName: "Page Hero",
          id: "services-hero",
          procLabel: "Services",
          heading: "Your app, built on Convex and Vex by the person who builds Vex.",
          lead: [
            paragraph(
              "Internal tools or customer-facing products: I build the web application on Convex and Vex, then hand it over with an admin panel your team can run it from. The price depends on how complex the app is.",
            ),
          ],
          primaryCtaLabel: "Email agency@vexcms.dev",
          primaryCtaHref: "mailto:agency@vexcms.dev",
        },
        {
          blockType: BLOCK_SLUG_SERVICES_PACKAGE,
          blockName: "Services Package",
          id: "services-package",
          procLabel: "A fixed-price starting point",
          channel: "CH 05",
          heading: "A marketing site at a fixed price",
          packageEyebrow: "Marketing site",
          price: "$6,500",
          priceUnit: "fixed",
          note:
            "Fixed price, for about 30 hours of work. Work beyond that scope, such as extra pages, custom integrations or anything outside the template, is quoted at $150–175 an hour before it starts.",
          actions: [{ label: "Start a project", href: "mailto:agency@vexcms.dev" }],
          includedHeading: "What's in it",
          included: [
            { label: "Schema design", icon: ["Check"] },
            { label: "Collections for pages, blocks and media", icon: ["Check"] },
            { label: "A themed Next.js frontend", icon: ["Check"] },
            { label: "Your content, seeded", icon: ["Check"] },
            { label: "Handed over to you", icon: ["Check"] },
          ],
          paymentHeading: "How do payment and sign-off work?",
          paymentSteps: [
            { text: "50% when the agreement is signed, 50% on delivery." },
            {
              text: "After delivery you have 10 business days to sign off. If you haven't by then, the build counts as accepted.",
            },
            {
              // LAWYER REVIEW: services payment and auto-acceptance
              text: `Invoices come directly from ${LEGAL_ENTITY_NAME} through Stripe. Services aren't sold through Paddle and Paddle's terms don't apply to them; the agreement we sign governs the project.`,
            },
          ],
          alsoHeading: "Everything else is quoted after a conversation",
          also: [
            { label: "Internal tools", tag: "quoted" },
            { label: "Migrations from Payload", tag: "quoted" },
            { label: "Vex on an existing Convex app", tag: "quoted" },
            { label: "Paid feature development", tag: "hourly" },
          ],
        },
        {
          blockType: BLOCK_SLUG_FAQ,
          blockName: "FAQ",
          id: "services-faq",
          heading: "Questions about working together",
          procLabel: "Questions",
          supportLink: "",
          items: [
            {
              question: "Who owns the code?",
              answer: [
                paragraph(
                  "Code written specifically for your project is yours. General improvements to Vex that come out of the work land in the open-source core or a free plugin, so everyone gets them.",
                ),
              ],
            },
          ],
        },
        {
          blockType: BLOCK_SLUG_CTA,
          blockName: "Call to Action",
          id: "services-cta",
          heading: "Start a project.",
          subheading: [paragraph("Tell me what you're building and when you need it.")],
          actions: [{ label: "Email agency@vexcms.dev", href: "mailto:agency@vexcms.dev" }],
        },
      ],
    },
  });
  if (existingServicesPage) {
    if (mode === "patch") {
      await update({ access: { bypass: true }, collection: TABLE_SLUG_PAGES, ctx, data: servicesPageDoc, id: existingServicesPage._id });
      patched.push("page:services");
    } else {
      skipped.push("page:services");
    }
  } else {
    await create({ access: { bypass: true }, collection: TABLE_SLUG_PAGES, ctx, data: servicesPageDoc, status: "published" });
    created.push("page:services");
  }

  const policyDocs: WithoutSystemFields<Doc<typeof TABLE_SLUG_POLICIES>>[] = [
    {
      title: "Terms of service",
      slug: POLICY_SLUGS.terms,
      lastUpdated: POLICIES_LAST_UPDATED,
      description:
        "The terms for using vexcms.dev and buying founding membership, sold through Paddle as merchant of record.",
      body: termsBody,
    },
    {
      title: "Refund policy",
      slug: POLICY_SLUGS.refunds,
      lastUpdated: POLICIES_LAST_UPDATED,
      description:
        "Every purchase is refundable within 14 days, no questions asked. This page explains how to ask and what a refund ends.",
      body: refundsBody,
    },
    {
      title: "Privacy notice",
      slug: POLICY_SLUGS.privacy,
      lastUpdated: POLICIES_LAST_UPDATED,
      description:
        "What vexcms.dev, the CLI and deployed VexCMS sites collect, why, who receives it, how long it's kept, and your rights.",
      body: privacyBody,
    },
  ];
  for (const policyDoc of policyDocs) {
    const [existingPolicy] = await find({
      access: { bypass: true },
      collection: TABLE_SLUG_POLICIES,
      ctx,
      withIndex: { name: "by_slug", range: (q) => q.eq("slug", policyDoc.slug) },
    });
    if (existingPolicy) {
      if (mode === "patch") {
        await update({ access: { bypass: true }, collection: TABLE_SLUG_POLICIES, ctx, data: policyDoc, id: existingPolicy._id });
        patched.push(`policy:${policyDoc.slug}`);
      } else {
        skipped.push(`policy:${policyDoc.slug}`);
      }
    } else {
      await create({ access: { bypass: true }, collection: TABLE_SLUG_POLICIES, ctx, data: policyDoc, status: "published" });
      created.push(`policy:${policyDoc.slug}`);
    }
  }

  // ── Posts ──────────────────────────────────────────────────────────────
  // Seeded as a draft (Design Decision 21): published from the admin on D1
  // morning. Unlike `pages`, a draft-only row has no published twin to find,
  // so the locator cannot filter on `vex_status: "published"` the way the
  // page locators above do — collect by slug and prefer a non-draft row, the
  // same preference order `getBySlugPreview` already uses.
  const announcementRows = await find({
    access: { bypass: true },
    collection: TABLE_SLUG_POSTS,
    ctx,
    drafts: true,
    withIndex: { name: "by_slug", range: (q) => q.eq("slug", "vexcms-0-1-0") },
  });
  const existingAnnouncementPost =
    announcementRows.find((row) => row.vex_status !== "draft") ?? announcementRows[0];
  const announcementSeedStatus = "draft" as const;
  const announcementPostDoc: WithoutSystemFields<Doc<typeof TABLE_SLUG_POSTS>> = {
    title: "VexCMS 0.1.0",
    slug: "vexcms-0-1-0",
    excerpt:
      "PLACEHOLDER — replace before D1: VexCMS is Apache-2.0 licensed, built and maintained by one developer.",
    body: [
      { type: "h2", children: [{ text: "VexCMS 0.1.0" }] },
      { type: "p", children: [{ text: "VexCMS is Apache-2.0 licensed." }] },
      {
        type: "p",
        children: [
          {
            text: "PLACEHOLDER — replace before D1: the real announcement copy for this release goes here.",
          },
        ],
      },
      { type: "h2", children: [{ text: "What's next" }] },
      {
        type: "p",
        children: [
          {
            text: "Everything below is free and lands in the Apache-2.0 core. It ships in this order.",
          },
        ],
      },
      {
        type: "ol",
        children: [
          { type: "li", children: [{ text: "vex init" }] },
          { type: "li", children: [{ text: "Plugin launch" }] },
          { type: "li", children: [{ text: "Form builder, SEO fields and localization" }] },
          { type: "li", children: [{ text: "Brownfield adoption" }] },
          {
            type: "li",
            children: [{ text: "Voted features, in the order the roadmap vote sets" }],
          },
        ],
      },
      { type: "h2", children: [{ text: "Who builds this" }] },
      {
        type: "p",
        children: [
          {
            text:
              "VexCMS is built and maintained by one developer, @ianyimi (https://github.com/ianyimi), " +
              "in their free time. New issues are triaged within a week; how fast a fix lands depends " +
              "on its severity and on sponsorship.",
          },
        ],
      },
      { type: "h2", children: [{ text: "Follow" }] },
      {
        type: "p",
        children: [
          {
            text:
              "Release emails: one email per release, nothing else — subscribe at " +
              "https://buttondown.com/vexcms.",
          },
        ],
      },
    ],
  };
  // D1 publish guard: `reinit` reconciles every other seeded document
  // unconditionally, but once an admin has published this post from the
  // panel, blind-patching it back to this file's hard-coded `draft` status
  // would silently unpublish the live announcement and overwrite its real
  // body with this skeleton. Only skip when the LOCATED row is the
  // published twin (`existingAnnouncementPost.vex_status !== "draft"`,
  // same predicate the locator above uses) and this file still says
  // `draft` — the inverse (seed flips to `"published"` on D1, cross-spec
  // decision 1) is allowed to patch through normally.
  const announcementPublishedInAdmin =
    existingAnnouncementPost !== undefined && existingAnnouncementPost.vex_status !== "draft";
  if (existingAnnouncementPost) {
    if (mode === "patch") {
      if (announcementPublishedInAdmin && announcementSeedStatus === "draft") {
        skipped.push("post:vexcms-0-1-0 (published in admin; seed is draft)");
      } else if (announcementPublishedInAdmin) {
        await update({ access: { bypass: true }, collection: TABLE_SLUG_POSTS, ctx, data: announcementPostDoc, id: existingAnnouncementPost._id });
        patched.push("post:vexcms-0-1-0");
      } else {
        // `update()` unconditionally rejects a draft-status row ("use
        // versions.saveDraft to edit it" — `update/server.ts`); the
        // announcement is still a draft pre-D1, so patching it goes
        // through `saveDraft` instead.
        await saveDraft({
          access: { bypass: true },
          collection: TABLE_SLUG_POSTS,
          config,
          ctx,
          data: announcementPostDoc,
          id: existingAnnouncementPost._id,
        });
        patched.push("post:vexcms-0-1-0");
      }
    } else {
      skipped.push("post:vexcms-0-1-0");
    }
  } else {
    await create({
      access: { bypass: true },
      collection: TABLE_SLUG_POSTS,
      ctx,
      data: announcementPostDoc,
      status: announcementSeedStatus,
    });
    created.push("post:vexcms-0-1-0");
  }

  // ── Testimonials ──────────────────────────────────────────────────────
  // 200 deterministic rows, insert-if-missing as a single batch (checked by
  // total count) — there is no natural per-row identifier to reconcile
  // against, so re-running never touches this section once seeded. Mirrors
  // `apps/test`'s testimonials section: `source` rotates through all 4
  // values, `rating` 1-5, `featured`/`approved` each roughly 1 in 3,
  // `internalScore` spans 10-99 with every 4th row under 50 (the "Needs
  // Review" hidden-where preset). `contributorId` is only set when the
  // `user` table already has rows — www seeds before the first sign-in, so
  // it can be empty and this must never throw.
  const existingTestimonials = await find({ access: { bypass: true }, collection: TABLE_SLUG_TESTIMONIALS, ctx, limit: 1 });
  if (existingTestimonials.length > 0) {
    skipped.push("testimonials (already seeded)");
  } else {
    const contributors = await find({ access: { bypass: true }, collection: TABLE_SLUG_USERS, ctx, limit: 3 });
    const sources = Object.values(TESTIMONIAL_SOURCES);
    const companies = [
      "Northwind",
      "Acme Robotics",
      "Globex",
      "Initech",
      "Umbrella Labs",
      "Hooli",
      "Soylent",
      "Stark Industries",
    ];
    const names = [
      "Alex Rivera",
      "Jordan Lee",
      "Sam Patel",
      "Morgan Chen",
      "Taylor Brooks",
      "Casey Nguyen",
      "Riley Okafor",
      "Jamie Fischer",
      "Drew Tanaka",
      "Avery Costa",
    ];
    for (let i = 0; i < 200; i++) {
      const name = names[i % names.length];
      await create({
        access: { bypass: true },
        collection: TABLE_SLUG_TESTIMONIALS,
        ctx,
        data: {
          customerName: `${name} ${i}`,
          company: companies[i % companies.length],
          quote: `Testimonial #${i} — switching to VexCMS cut our admin workflow time dramatically.`,
          rating: (i % 5) + 1,
          source: [sources[i % sources.length]],
          featured: i % 3 === 0,
          approved: i % 3 !== 1,
          contributorId:
            contributors.length > 0 ? [contributors[i % contributors.length]._id] : undefined,
          internalScore: 10 + ((i * 7) % 90),
        },
      });
    }
    created.push("testimonials x200");
  }

  // ── Products ─────────────────────────────────────────────────────────
  // 10 deterministic rows, insert-if-missing as a single batch. Exercises
  // every field type the collection declares (`date`, `color`, `url`,
  // `email`, `json`, `group`, `array`): `status` rotates through all 3
  // values, `archived` true for every 5th row (hidden from the Catalog/
  // Pricing preset views), `highlights`/`specs`/`metadata` populated so the
  // Fields tab has real nested data to show.
  const existingProducts = await find({ access: { bypass: true }, collection: TABLE_SLUG_PRODUCTS, ctx, limit: 1 });
  if (existingProducts.length > 0) {
    skipped.push("products (already seeded)");
  } else {
    const productStatuses = Object.values(PRODUCT_STATUSES);
    const productNames = [
      "Launchpad",
      "Pulse",
      "Nimbus",
      "Forge",
      "Beacon",
      "Relay",
      "Atlas",
      "Cascade",
      "Vertex",
      "Horizon",
    ];
    const baseLaunchedOn = new Date("2024-01-08T00:00:00Z").getTime();
    for (let i = 0; i < 10; i++) {
      const productName = productNames[i];
      const slug = productName.toLowerCase();
      await create({
        access: { bypass: true },
        collection: TABLE_SLUG_PRODUCTS,
        ctx,
        data: assignArrayItemIds({
          fields: products.fields,
          data: {
            name: productName,
            tagline: `${productName} keeps your ${i % 2 === 0 ? "team" : "pipeline"} moving.`,
            description: `${productName} is a demo catalog entry seeded to exercise every field type the products collection declares — ${slug}.`,
            status: [productStatuses[i % productStatuses.length]],
            archived: i % 5 === 0,
            price: 19 + i * 10,
            launchedOn: baseLaunchedOn + i * 15 * 24 * 60 * 60 * 1000,
            website: `https://products.vexcms.dev/${slug}`,
            supportEmail: `support+${slug}@vexcms.dev`,
            brandColor: `oklch(${(60 + i * 2) % 100}% 0.18 ${(i * 36) % 360})`,
            highlights: [
              {
                id: `${slug}-h1`,
                title: "Fast setup",
                detail: `${productName} ships with sane defaults.`,
              },
              {
                id: `${slug}-h2`,
                title: "Scales with you",
                detail: `${productName} grows from one team to many.`,
              },
            ],
            specs: { sku: `SKU-${1000 + i}`, weightGrams: 100 + i * 50 },
            metadata: { tier: productStatuses[i % productStatuses.length], seedIndex: i },
          },
        }),
      });
    }
    created.push("products x10");
  }

  // ── Leads ────────────────────────────────────────────────────────────
  // 60 deterministic rows, insert-if-missing as a single batch. `source`
  // rotates through all 4 values, `status` through all 5, `score` spans
  // 0-100 with every 4th row at 80+ (the "Hot Leads" hidden-where preset),
  // `subscribed` true for roughly 1 in 3 (the "Newsletter" preset).
  const existingLeads = await find({ access: { bypass: true }, collection: TABLE_SLUG_LEADS, ctx, limit: 1 });
  if (existingLeads.length > 0) {
    skipped.push("leads (already seeded)");
  } else {
    const leadSources = Object.values(LEAD_SOURCES);
    const leadStatuses = Object.values(LEAD_STATUSES);
    const companies = [
      "Northwind",
      "Acme Robotics",
      "Globex",
      "Initech",
      "Umbrella Labs",
      "Hooli",
      "Soylent",
      "Stark Industries",
      "Wayne Enterprises",
      "Cyberdyne",
    ];
    const names = [
      "Blake Harmon",
      "Noa Feldman",
      "Priya Shah",
      "Lena Ortiz",
      "Mateo Diaz",
      "Sora Kim",
      "Theo Novak",
      "Yuki Sato",
      "Imani Clarke",
      "Rafael Costa",
    ];
    const baseFollowUpOn = new Date("2024-02-01T00:00:00Z").getTime();
    for (let i = 0; i < 60; i++) {
      const name = names[i % names.length];
      const company = companies[i % companies.length];
      await create({
        access: { bypass: true },
        collection: TABLE_SLUG_LEADS,
        ctx,
        data: {
          fullName: `${name} ${i}`,
          company,
          email: `${name.toLowerCase().replace(" ", ".")}${i}@${company.toLowerCase().replace(/\s+/g, "")}.example`,
          source: [leadSources[i % leadSources.length]],
          status: [leadStatuses[i % leadStatuses.length]],
          score: i % 4 === 0 ? 80 + (i % 20) : (i * 13) % 80,
          internalNotes: `Lead #${i} — follow up after the ${leadStatuses[i % leadStatuses.length]} touchpoint.`,
          followUpOn: baseFollowUpOn + i * 7 * 24 * 60 * 60 * 1000,
          subscribed: i % 3 === 0,
        },
      });
    }
    created.push("leads x60");
  }

  return { created, patched, skipped };
}

/**
 * Seed a deployment, inserting only what is missing.
 *
 * This is what a fresh scaffold runs. It deliberately does NOT update a
 * document that already exists, so it can never clobber an editor's work —
 * which also means editing this file does nothing to an already-seeded
 * deployment. Use `reinit` for that.
 *
 * Run from terminal: `pnpm seed` (`npx convex run seed:init`)
 */
export const init = vexInternalMutation({
  args: {},
  handler: async (ctx) => runSeed(ctx, "insert"),
});

/**
 * Re-seed a deployment, reconciling every seeded document in place.
 *
 * Same content as `init`, but an existing document is patched instead of
 * skipped, so this file becomes the source of truth for seeded content and a
 * content change ships by editing it and re-running. Nothing is deleted and
 * nothing is duplicated: documents are matched on name or slug, so ids,
 * relationships pointing at them, and any field this file does not set all
 * survive.
 *
 * This overwrites admin-panel edits to the fields seeded here. That is the
 * intended behaviour — it is a reconcile, not a merge.
 *
 * Run from terminal: `pnpm seed:reinit` (`npx convex run seed:reinit`)
 */
export const reinit = vexInternalMutation({
  args: {},
  handler: async (ctx) => runSeed(ctx, "patch"),
});
