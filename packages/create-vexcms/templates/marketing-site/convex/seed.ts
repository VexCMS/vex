import type { WithoutSystemFields } from "convex/server";

import { assignArrayItemIds } from "@vexcms/core";

import {
  GLOBAL_SLUG_SITE_SETTINGS,
  TABLE_SLUG_FOOTERS,
  TABLE_SLUG_HEADERS,
  TABLE_SLUG_PAGES,
  TABLE_SLUG_THEMES,
} from "~/db/constants";
import { paragraph } from "~/lib/richTextNodes";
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
  BLOCK_SLUG_STATS,
} from "~/vexcms/blocks/constants";
import { footers, headers, pages } from "~/vexcms/collections";
import { create, find, globals } from "~/vexcms/api";

import type { Doc } from "./_generated/dataModel";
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

/**
 * Initialize a fresh scaffold with a complete marketing site: the 7 theme
 * presets ("Control × Ember" active by default), site settings, a header, a
 * footer, and a fully assembled home page built from every block's shipped
 * defaults.
 *
 * Safe to run repeatedly — every insert is guarded by an existence check
 * keyed on a natural identifier (theme/header/footer name, page slug, or the
 * `siteSettings` singleton), so re-running after hand-edits in the admin
 * panel never duplicates or clobbers them.
 *
 * Run from terminal: `npx convex run seed:init`
 */
export const init = vexInternalMutation({
  args: {},
  handler: async (ctx) => {
    const created: string[] = [];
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
        skipped.push(`theme:${preset.name}`);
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
    if (existingSettings) {
      skipped.push("siteSettings");
    } else {
      await globals.upsert({
        ctx,
        slug: GLOBAL_SLUG_SITE_SETTINGS,
        data: {
          name: "VexCMS",
          description: "A headless CMS built natively on Convex.",
          activeTheme: activeThemeId ? [activeThemeId] : [],
        },
        access: { bypass: true },
      });
      created.push("siteSettings");
    }

    const [existingHeader] = await find({
      access: { bypass: true },
      collection: TABLE_SLUG_HEADERS,
      ctx,
      withIndex: { name: "by_name", range: (q) => q.eq("name", "Main Header") },
    });
    if (existingHeader) {
      skipped.push("header");
    } else {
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
                // A scaffolded project has no always-visible admin affordance in
                // the header (`Header/index.tsx` still gates on
                // `useCanAccessAdminPanel()`), so this nav item is the owner's
                // route to the panel. `/admin` is gated server-side, so linking
                // it publicly exposes nothing. `apps/www` drops this entry
                // because its header renders a button unconditionally.
                { label: "Admin", href: "/admin" },
              ],
              actionButtons: [
                {
                  label: "GitHub",
                  href: "https://github.com/VexCMS/vex",
                  variant: ["ghost"],
                },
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
      await create({
        access: { bypass: true },
        collection: TABLE_SLUG_HEADERS,
        ctx,
        data: headerDoc,
      });
      created.push("header");
    }

    const [existingFooter] = await find({
      access: { bypass: true },
      collection: TABLE_SLUG_FOOTERS,
      ctx,
      withIndex: { name: "by_name", range: (q) => q.eq("name", "Main Footer") },
    });
    if (existingFooter) {
      skipped.push("footer");
    } else {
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
              copyright: "VexCMS. Apache-2.0 licensed.",
              links: [
                { label: "Features", href: "/features" },
                { label: "Roadmap", href: "/roadmap" },
                { label: "Docs", href: "https://docs.vexcms.dev" },
                {
                  label: "Quickstart",
                  href: "https://docs.vexcms.dev/guides/quickstart/",
                },
                { label: "Admin demo", href: "/admin" },
                {
                  label: "npm",
                  href: "https://www.npmjs.com/package/@vexcms/core",
                },
                {
                  label: "Licence",
                  href: "https://github.com/VexCMS/vex/blob/master/LICENSE",
                },
                { label: "Convex", href: "https://convex.dev" },
              ],
              socialLinks: [
                {
                  platform: "GitHub",
                  href: "https://github.com/VexCMS/vex",
                  icon: "Github",
                },
              ],
            },
          ],
        },
      });
      await create({
        access: { bypass: true },
        collection: TABLE_SLUG_FOOTERS,
        ctx,
        data: footerDoc,
      });
      created.push("footer");
    }

    const [existingHome] = await find({
      access: { bypass: true },
      collection: TABLE_SLUG_PAGES,
      ctx,
      withIndex: { name: "by_slug", range: (q) => q.eq("slug", "home") },
    });
    if (existingHome) {
      skipped.push("page:home");
    } else {
      await create({
        access: { bypass: true },
        collection: TABLE_SLUG_PAGES,
        ctx,
        status: "published",
        data: assignArrayItemIds({
          fields: pages.fields,
          data: {
            title: "Home",
            slug: "home",
            blocks: [
              {
                blockType: BLOCK_SLUG_HERO,
                blockName: "Hero",
                id: "home-hero",
                variant: ["full"],
                installCommand: "pnpm create vexcms@alpha",
                badgeText: "v0.1.0-alpha — now on npm",
                badgeLink: "https://www.npmjs.com/package/@vexcms/core",
                heading: "The CMS that thinks in types.",
                subheading:
                  "A headless CMS built natively on Convex. Declare your collections in TypeScript and Vex generates the Convex schema and the types. The Local API keeps every read and write type-safe, and Convex delivers every edit to every subscriber in milliseconds.",
                primaryCtaLabel: "Read the docs",
                primaryCtaHref: "https://docs.vexcms.dev/guides/quickstart/",
                secondaryCtaLabel: "View on GitHub",
                secondaryCtaHref: "https://github.com/VexCMS/vex",
              },
              {
                blockType: BLOCK_SLUG_STATS,
                blockName: "Stats",
                id: "home-stats",
                items: [
                  {
                    value: "20",
                    label: "field types",
                    description:
                      "text, url, number, checkbox, select, date, color, upload, relationship, group, array, blocks, richtext, email, textarea, json, keyValue, bytes, variant, commitTs",
                  },
                  {
                    value: "8",
                    label: "published packages",
                    description:
                      "core, react, next, cli, better-auth, file-storage-convex, create-vexcms",
                  },
                  {
                    value: "0",
                    label: "database config",
                    description:
                      "Convex is your backend. There is no connection string",
                  },
                  {
                    value: "1",
                    label: "command to start",
                    description:
                      "pnpm create vexcms@alpha scaffolds Next.js, Convex, auth, and the admin panel",
                  },
                ],
              },
              {
                blockType: BLOCK_SLUG_FEATURES,
                blockName: "Features",
                id: "home-features",
                heading: "Everything comes from one schema.",
                subheading:
                  "Collections, the Convex tables behind them, the TypeScript types, the Zod validators, the admin forms, and the access rules are all derived from the same declaration.",
                features: [
                  {
                    title: "Convex-native codegen",
                    description:
                      "vex dev writes your Convex schema, TypeScript interfaces, and Zod validators straight from defineCollection(). You never maintain schema.ts by hand",
                    icon: "Wand",
                  },
                  {
                    title: "End-to-end types",
                    description:
                      "Fields, relationships, and query return types are checked from the database to the component. Rename a field and the compiler names every call site",
                    icon: "ShieldCheck",
                  },
                  {
                    title: "Real-time admin panel",
                    description:
                      "Every list view is a Convex subscription. Pagination, live totalDocs, and bulk operations update without a refetch",
                    icon: "Radio",
                  },
                  {
                    title: "RBAC with indexed access",
                    description:
                      "Document-level rules with { constraints } that compile to withIndex ranges inside the query, plus per-call access.action / access.bypass and an anonRole fallback",
                    icon: "Lock",
                  },
                  {
                    title: "Globals and themes",
                    description:
                      "defineGlobal() gives you singletons like site settings. Themes are a collection — 32 shadcn tokens × light and dark, stored as oklch and applied on first paint",
                    icon: "Boxes",
                  },
                  {
                    title: "Page-builder blocks",
                    description:
                      "A blocks field composes typed content blocks into a discriminated union. Each block is a config plus a React renderer, colocated",
                    icon: "LayoutGrid",
                  },
                ],
              },
              {
                blockType: BLOCK_SLUG_CODE_SHOWCASE,
                blockName: "Code Showcase",
                id: "home-code-showcase",
                heading: "Write the collection. Get the database.",
                subheading:
                  "A blog's Articles collection on the left, hand-written once. On the right, the Convex schema vex dev emits from it — validators, ids, and indexes included, never edited by hand.",
                panes: [
                  {
                    label: "You write",
                    filename: "src/vexcms/collections/articles.ts",
                    language: ["ts"],
                    authored: ["authored"],
                    code: `export const articles = defineCollection({
  slug: "articles",
  admin: { useAsTitle: "title", icon: "Newspaper" },
  fields: {
    title: text({ label: "Title", required: true }),
    slug: text({ label: "Slug", required: true, index: "by_slug" }),
    excerpt: text({ label: "Excerpt" }),
    featured: checkbox({ label: "Featured" }),
    readingMinutes: number({ label: "Reading Minutes" }),
    coverImage: upload({ to: "images", label: "Cover Image" }),
    author: relationship({ label: "Author", collection: { slug: "authors" } }),
    tags: array({ label: "Tags", items: text({ label: "Tag" }) }),
    seo: group({
      label: "SEO",
      fields: {
        metaTitle: text({ label: "Meta Title" }),
        metaDescription: text({ label: "Meta Description" }),
      },
    }),
  },
  labels: { singular: "Article", plural: "Articles" },
})`,
                  },
                  {
                    label: "Vex generates",
                    filename: "convex/vex.schema.ts",
                    language: ["ts"],
                    authored: ["generated"],
                    code: `// ⚠️ AUTO-GENERATED BY VEX CMS — DO NOT EDIT ⚠️
// Run 'vex dev' or 'vex generate' to update this file.

import { defineTable } from "convex/server"
import { v } from "convex/values"

export const articles = defineTable({
  title: v.string(),
  slug: v.string(),
  excerpt: v.optional(v.string()),
  featured: v.optional(v.boolean()),
  readingMinutes: v.optional(v.number()),
  coverImage: v.optional(v.array(v.id("images"))),
  author: v.optional(v.array(v.id("authors"))),
  tags: v.optional(v.array(v.string())),
  seo: v.optional(
    v.object({ metaTitle: v.optional(v.string()), metaDescription: v.optional(v.string()) })
  ),
})
  .index("by_slug", ["slug"])
  .index("by_author", ["author"])`,
                  },
                ],
              },
              {
                blockType: BLOCK_SLUG_HOW_IT_WORKS,
                blockName: "How It Works",
                id: "home-how-it-works",
                heading: "From nothing to a live app and its admin panel in four steps.",
                subheading:
                  "No boilerplate and no config files to wrestle with — the scaffolder wires Convex, auth, and the admin panel for you.",
                steps: [
                  {
                    icon: "Terminal",
                    title: "Scaffold your project",
                    description:
                      "pnpm create vexcms@alpha gives you a Next.js app with Convex, Better Auth, and the admin panel already wired",
                  },
                  {
                    icon: "Code",
                    title: "Define your schema",
                    description:
                      "Declare collections with defineCollection() and the field helpers. vex dev watches and regenerates your Convex schema, types, and validators",
                  },
                  {
                    icon: "LayoutGrid",
                    title: "Build with blocks",
                    description:
                      "Compose pages from typed content blocks. Each block is a config plus a renderer, edited from the admin panel",
                  },
                  {
                    icon: "Rocket",
                    title: "Deploy and go live",
                    description:
                      "Push to Convex, deploy the Next.js app. Content changes propagate to every subscriber with no cache invalidation",
                  },
                ],
              },
              {
                blockType: BLOCK_SLUG_ROADMAP,
                blockName: "Roadmap",
                id: "home-roadmap",
                heading: "Roadmap",
                subheading:
                  "What we've shipped and what's coming next. Vex is actively developed and everything ships as 0.1.0-alpha.",
                items: [
                  {
                    feature: "20 field types",
                    description:
                      "text, url, color, number, checkbox, date, select, relationship, array, group, blocks, upload, richtext, json, email, textarea, keyValue, bytes, variant, and commitTs.",
                    status: ["shipped"],
                  },
                  {
                    feature: "Convex Schema Codegen",
                    description:
                      "vex dev / vex generate write your Convex schema, TypeScript types, and Zod validators from defineCollection() — no hand-written schema.ts.",
                    status: ["shipped"],
                  },
                  {
                    feature: "Real-time admin panel",
                    description:
                      "DataTable with pagination, live totalDocs, and bulk operations — every list view is a Convex subscription.",
                    status: ["shipped"],
                  },
                  {
                    feature: "Media library",
                    description:
                      "Convex file storage adapter with a searchable, paginated media picker built into every upload field.",
                    status: ["shipped"],
                  },
                  {
                    feature: "RBAC & Access Control",
                    description:
                      "Document-level access rules, indexed constraints that compile to withIndex ranges, per-call access.action/bypass overrides, and an anonRole fallback for public reads.",
                    status: ["shipped"],
                  },
                  {
                    feature: "Custom theme system",
                    description:
                      "Database-driven themes with light/dark mode, 32 shadcn tokens per mode, and OKLCH color support — live-updates with zero page reload.",
                    status: ["shipped"],
                  },
                  {
                    feature: "Better Auth integration",
                    description:
                      "Email/password and OAuth out of the box, with organizations and API keys as opt-in plugins.",
                    status: ["shipped"],
                  },
                  {
                    feature: "CLI & scaffolder",
                    description:
                      "vex dev, vex generate, and create-vexcms for instant project setup — bare or full marketing-site templates.",
                    status: ["shipped"],
                  },
                  {
                    feature: "Live preview",
                    description:
                      "Unsaved form state, streamed onto your real route — the preview is your production page, not a parallel render path. Origin-allowlisted and gated per request.",
                    status: ["shipped"],
                  },
                  {
                    feature: "Versioning & drafts",
                    description: "Draft/publish workflow with autosave, version history, restore, and unpublish.",
                    status: ["shipped"],
                  },
                  {
                    feature: "Lifecycle Hooks & Validation",
                    description:
                      "beforeChange/beforeDelete and afterChange/afterDelete, plus an async validate() that receives a ctx typed to your own data model — min and max are enforced on every write, not only in the admin form.",
                    status: ["shipped"],
                  },
                  {
                    feature: "Field input consistency pass",
                    description:
                      "Touch-ups across field inputs — relationship, upload, array, and blocks — for consistent interaction patterns in the admin panel.",
                    status: ["shipped"],
                  },
                  {
                    feature: "Richtext, JSON, Email & Textarea Fields",
                    description:
                      "Plate.js-powered rich text, structured JSON, email, and multi-line text inputs.",
                    status: ["shipped"],
                  },
                  {
                    feature: "Team Management & API Keys",
                    description:
                      "Invite users, assign roles, and issue scoped read-only API tokens for external integrations.",
                    status: ["planned"],
                  },
                  {
                    feature: "Form Builder",
                    description:
                      "Composable form fields beyond content editing, with generated validation and submission storage.",
                    status: ["planned"],
                  },
                ],
              },
              {
                blockType: BLOCK_SLUG_FAQ,
                blockName: "FAQ",
                id: "home-faq",
                heading: "Questions we keep getting.",
                subheading: "",
                supportLink: "https://github.com/VexCMS/vex/issues",
                items: [
                  {
                    question: "What is VexCMS?",
                    answer: [
                      paragraph(
                        "A headless content management system that runs inside your Convex backend. You define collections in TypeScript. Vex generates the Convex schema and types and exports typed read and write functions, giving you and your team a real-time data management solution."
                      ),
                    ],
                  },
                  {
                    question:
                      "How is this different from other headless CMS platforms?",
                    answer: [
                      paragraph(
                        "If you build on Convex, other headless CMSs keep your content in a separate backend, so that content loses Convex's real-time updates and scaling. Vex keeps your content with your application data. Convex is your backend and your schema is code. Every read is a live subscription, not a request."
                      ),
                    ],
                  },
                  {
                    question: "Does it generate my queries?",
                    answer: [
                      paragraph(
                        "No. vex dev generates the Convex schema, the TypeScript types, and the Zod validators. You write your own queries and mutations and call the Local API (find, get, create, update, remove) inside them. Vex only steps into a query when access control is on: then the Local API returns only the documents the caller is allowed to read, and rejects writes they aren't allowed to make."
                      ),
                    ],
                  },
                  {
                    question: "I already use Payload. Why would I switch?",
                    answer: [
                      paragraph(
                        "For Convex. Convex is more than a database: it's a backend platform that scales with your users, where every read is a live subscription and every mutation is a transaction. Your content gets all of that, plus Convex's scheduling, file storage, and search, and you drop the database to operate, the adapter layer, and the cache invalidation. See the features page for what Vex adds on top. The config will also feel familiar, so your content modelling carries over."
                      ),
                    ],
                  },
                  {
                    question: "Do I need to know Convex?",
                    answer: [
                      paragraph(
                        "It helps, and it pays off. Everything you learn about Convex applies to your app, not to a CMS abstraction. Day to day, you write field definitions and the CLI does the rest."
                      ),
                    ],
                  },
                  {
                    question: "Is it production ready?",
                    answer: [
                      paragraph(
                        "Not yet. Already done: 20 field types, schema and type generation, the real-time admin panel, document- and field-level access control, lifecycle hooks with server-side validation, live preview, versioning and drafts, the list-view and edit-view overhauls, and a responsive pass. 0.1.0 is the first release meant for production. The roadmap has what's left."
                      ),
                    ],
                  },
                  {
                    question: "Which frameworks does it support?",
                    answer: [
                      paragraph(
                        "The data layer works with any Convex client. The admin panel runs on Next.js today, through @vexcms/next and @vexcms/react. Those packages also ship prerendering, sitemap and robots helpers, and cache purging on save. A TanStack Start adapter is on the roadmap. Add your vote in the roadmap vote on GitHub Discussions to move it up the list."
                      ),
                    ],
                  },
                  {
                    question: "What does it cost?",
                    answer: [
                      paragraph(
                        "Every field type, the admin panel, the CLI, RBAC, drafts, live preview, and hooks are in the Apache-2.0 core. You pay Convex for usage, and Convex has a free tier. Paid add-ons may come later, as separate packages. The core stays Apache-2.0, and nothing free becomes paid."
                      ),
                    ],
                  },
                  {
                    question: "Who builds Vex?",
                    answer: [
                      paragraph(
                        "VexCMS is built and maintained by one developer, @ianyimi, in their free time. New issues are triaged within a week; how fast a fix lands depends on its severity and on sponsorship. Sponsoring buys more of that time, which goes to bug fixes first and then the free roadmap."
                      ),
                    ],
                  },
                ],
              },
              {
                blockType: BLOCK_SLUG_CTA,
                blockName: "CTA",
                id: "home-cta",
                heading: "Start with a schema. Ship in an hour.",
                subheading:
                  "Scaffold a Next.js + Convex project with authentication, the admin panel, and this marketing site already seeded.",
                actions: [
                  {
                    label: "Read the docs",
                    href: "https://docs.vexcms.dev/guides/quickstart/",
                  },
                  {
                    label: "View on GitHub",
                    href: "https://github.com/VexCMS/vex",
                  },
                ],
              },
            ],
          },
        }),
      });
      created.push("page:home");
    }

    const [existingFeatures] = await find({
      access: { bypass: true },
      collection: TABLE_SLUG_PAGES,
      ctx,
      withIndex: { name: "by_slug", range: (q) => q.eq("slug", "features") },
    });
    if (existingFeatures) {
      skipped.push("page:features");
    } else {
      await create({
        access: { bypass: true },
        collection: TABLE_SLUG_PAGES,
        ctx,
        status: "published",
        data: assignArrayItemIds({
          fields: pages.fields,
          data: {
            title: "Features",
            slug: "features",
            blocks: [
              {
                blockType: BLOCK_SLUG_HERO,
                blockName: "Hero",
                id: "features-hero",
                variant: ["compact"],
                heading: "Everything comes from one schema.",
                subheading:
                  "Collections, the Convex tables behind them, the TypeScript types, the Zod validators, the admin forms, and the access rules are all derived from the same declaration.",
                primaryCtaLabel: "Read the docs",
                primaryCtaHref: "https://docs.vexcms.dev/guides/quickstart/",
              },
              {
                blockType: BLOCK_SLUG_FEATURES,
                blockName: "Features",
                id: "features-features",
                heading: "Everything you need to manage content",
                subheading:
                  "Built on Convex's real-time infrastructure with a developer experience that doesn't compromise on power.",
                features: [
                  {
                    title: "Real-Time by Default",
                    description:
                      "Every query is live. Content updates appear instantly across all connected clients — no polling, no webhooks.",
                    icon: "Zap",
                  },
                  {
                    title: "Type-Safe Schemas",
                    description:
                      "Define your collections with TypeScript. Vex generates Convex schemas and Zod validators; the Local API keeps every read and write type-safe.",
                    icon: "Shield",
                  },
                  {
                    title: "Developer First",
                    description:
                      "Code-first configuration, CLI tooling, and a clean API. Build with the tools you already know and love.",
                    icon: "Code",
                  },
                ],
              },
              {
                blockType: BLOCK_SLUG_HOW_IT_WORKS,
                blockName: "How It Works",
                id: "features-how-it-works",
                heading: "Get started in minutes",
                subheading:
                  "From zero to a fully functional CMS in four steps. No boilerplate, no config files to wrestle with.",
                steps: [
                  {
                    icon: "Terminal",
                    title: "Scaffold your project",
                    description:
                      "pnpm create vexcms@alpha gives you a Next.js app with Convex, Better Auth, and the admin panel already wired",
                  },
                  {
                    icon: "Code",
                    title: "Define your schema",
                    description:
                      "Use defineCollection() and field helpers to declare your content model in TypeScript. Vex generates your Convex schema, types, and Zod validators automatically.",
                  },
                  {
                    icon: "LayoutGrid",
                    title: "Build with blocks",
                    description:
                      "Compose pages from typed content blocks. Each block is a config plus a renderer, edited from the admin panel",
                  },
                  {
                    icon: "Rocket",
                    title: "Deploy and go live",
                    description:
                      "Push to Convex and deploy your Next.js app. Real-time content updates flow to every connected client instantly — no cache invalidation needed.",
                  },
                ],
              },
              {
                blockType: BLOCK_SLUG_CTA,
                blockName: "CTA",
                id: "features-cta",
                heading: "Start with a schema. Ship in an hour.",
                subheading:
                  "Scaffold a Next.js + Convex project with authentication, the admin panel, and this marketing site already seeded.",
                actions: [
                  {
                    label: "Read the docs",
                    href: "https://docs.vexcms.dev/guides/quickstart/",
                  },
                  {
                    label: "View on GitHub",
                    href: "https://github.com/VexCMS/vex",
                  },
                ],
              },
            ],
          },
        }),
      });
      created.push("page:features");
    }

    const [existingRoadmapPage] = await find({
      access: { bypass: true },
      collection: TABLE_SLUG_PAGES,
      ctx,
      withIndex: { name: "by_slug", range: (q) => q.eq("slug", "roadmap") },
    });
    if (existingRoadmapPage) {
      skipped.push("page:roadmap");
    } else {
      await create({
        access: { bypass: true },
        collection: TABLE_SLUG_PAGES,
        ctx,
        status: "published",
        data: assignArrayItemIds({
          fields: pages.fields,
          data: {
            title: "Roadmap",
            slug: "roadmap",
            blocks: [
              {
                blockType: BLOCK_SLUG_HERO,
                blockName: "Hero",
                id: "roadmap-hero",
                variant: ["compact"],
                heading: "Shipped, in progress, and being explored.",
                subheading:
                  "Vex is under active development. Everything ships as 0.1.0-alpha until the core feature set is stable enough for a v0.1.0 release. This page is edited from the admin panel, not from a source file.",
                primaryCtaLabel: "Read the docs",
                primaryCtaHref: "https://docs.vexcms.dev/guides/quickstart/",
              },
              {
                blockType: BLOCK_SLUG_ROADMAP,
                blockName: "Roadmap",
                id: "roadmap-roadmap",
                heading: "Roadmap",
                subheading:
                  "What's shipped and what's coming next. Vex is actively developed — this page tracks the real status.",
                items: [
                  {
                    feature: "20 field types",
                    description:
                      "text, url, color, number, checkbox, date, select, relationship, array, group, blocks, upload, richtext, json, email, textarea, keyValue, bytes, variant, and commitTs.",
                    status: ["shipped"],
                  },
                  {
                    feature: "Convex Schema Codegen",
                    description:
                      "vex dev / vex generate write your Convex schema, TypeScript types, and Zod validators from defineCollection() — no hand-written schema.ts.",
                    status: ["shipped"],
                  },
                  {
                    feature: "Real-time admin panel",
                    description:
                      "DataTable with pagination, live totalDocs, and bulk operations — every list view is a Convex subscription.",
                    status: ["shipped"],
                  },
                  {
                    feature: "Media library",
                    description:
                      "Convex file storage adapter with a searchable, paginated media picker built into every upload field.",
                    status: ["shipped"],
                  },
                  {
                    feature: "RBAC & Access Control",
                    description:
                      "Document-level access rules, indexed constraints that compile to withIndex ranges, per-call access.action/bypass overrides, and an anonRole fallback for public reads.",
                    status: ["shipped"],
                  },
                  {
                    feature: "Custom theme system",
                    description:
                      "Database-driven themes with light/dark mode, 32 shadcn tokens per mode, and OKLCH color support — live-updates with zero page reload.",
                    status: ["shipped"],
                  },
                  {
                    feature: "Better Auth integration",
                    description:
                      "Email/password and OAuth out of the box, with organizations and API keys as opt-in plugins.",
                    status: ["shipped"],
                  },
                  {
                    feature: "CLI & scaffolder",
                    description:
                      "vex dev, vex generate, and create-vexcms for instant project setup — bare or full marketing-site templates.",
                    status: ["shipped"],
                  },
                  {
                    feature: "Live preview",
                    description:
                      "Unsaved form state, streamed onto your real route — the preview is your production page, not a parallel render path. Origin-allowlisted and gated per request.",
                    status: ["shipped"],
                  },
                  {
                    feature: "Versioning & drafts",
                    description: "Draft/publish workflow with autosave, version history, restore, and unpublish.",
                    status: ["shipped"],
                  },
                  {
                    feature: "Lifecycle Hooks & Validation",
                    description:
                      "beforeChange/beforeDelete and afterChange/afterDelete, plus an async validate() that receives a ctx typed to your own data model — min and max are enforced on every write, not only in the admin form.",
                    status: ["shipped"],
                  },
                  {
                    feature: "Field input consistency pass",
                    description:
                      "Touch-ups across field inputs — relationship, upload, array, and blocks — for consistent interaction patterns in the admin panel.",
                    status: ["shipped"],
                  },
                  {
                    feature: "Richtext, JSON, Email & Textarea Fields",
                    description:
                      "Plate.js-powered rich text, structured JSON, email, and multi-line text inputs.",
                    status: ["shipped"],
                  },
                  {
                    feature: "Team Management & API Keys",
                    description:
                      "Invite users, assign roles, and issue scoped read-only API tokens for external integrations.",
                    status: ["planned"],
                  },
                  {
                    feature: "Form Builder",
                    description:
                      "Composable form fields beyond content editing, with generated validation and submission storage.",
                    status: ["planned"],
                  },
                ],
              },
              {
                blockType: BLOCK_SLUG_CTA,
                blockName: "CTA",
                id: "roadmap-cta",
                heading: "Start with a schema. Ship in an hour.",
                subheading:
                  "Scaffold a Next.js + Convex project with authentication, the admin panel, and this marketing site already seeded.",
                actions: [
                  {
                    label: "Read the docs",
                    href: "https://docs.vexcms.dev/guides/quickstart/",
                  },
                  {
                    label: "View on GitHub",
                    href: "https://github.com/VexCMS/vex",
                  },
                ],
              },
            ],
          },
        }),
      });
      created.push("page:roadmap");
    }

    return { created, skipped };
  },
});
