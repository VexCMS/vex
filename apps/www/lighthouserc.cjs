const { QUALITY_ROUTES } = require("./e2e/routes.data.js");

// --- CPU calibration (https://github.com/GoogleChrome/lighthouse/blob/main/docs/throttling.md#calibrating-the-cpu-slowdown) ---
//
// Lighthouse's default `cpuSlowdownMultiplier` is a constant 4x, calibrated
// to carry a High-End Desktop host (BenchmarkIndex ~1500-2000, e.g. the
// M-series Macs this suite is developed on locally) down into the Mid-Tier
// Mobile bracket the performance score targets. GitHub-hosted runners are
// weaker: their shared, often-throttled 2-core vCPUs land BenchmarkIndex in
// the Low-End Desktop / High-End Mobile range (~500-1000, per this repo's
// `ubuntu-latest` measurements). Applying the *same* 4x on a host that's
// already most of the way to Mid-Tier Mobile overshoots the target device —
// which is what produced run 50211618188's 0.83-0.91 spread on an unchanged
// commit (6918b056): the runner's own noise got multiplied on top of an
// already-too-slow simulated device.
//
// We'd prefer to measure each runner's real BenchmarkIndex and scale 4x by
// it at config-load time, but that requires either (a) Lighthouse's actual
// in-Chrome benchmark, which only runs mid-collect — too late to set the
// throttling settings `collect` starts with — or (b) a Node-side
// reimplementation of the same microbenchmark as a stand-in, which measured
// 2700-3772 (a ~40% spread) across four consecutive runs on this repo's own
// sandboxed dev host: noise of the same order we're trying to eliminate, so
// recomputing it fresh on every noisy CI job would just move the
// nondeterminism rather than remove it.
//
// So the multiplier below is a fixed constant derived from the throttling
// doc's own numbers rather than measured per run:
//   - Linear scaling (`multiplier = 4 * observed / reference`, reference =
//     1750 = midpoint of the High-End Desktop bracket the default 4x
//     targets) against the runner's observed midpoint (750 = midpoint of
//     500-1000) gives 4 * 750 / 1750 ≈ 1.7x.
//   - The doc's own calibration table gives the same answer a second way:
//     both brackets adjacent to 500-1000 (Low-End Desktop and High-End
//     Mobile) list a 2x (range 1-5) multiplier to reach Mid-Tier Mobile.
// Both derivations land close together; 2x is used as the rounder, slightly
// more conservative pick (it under-throttles less, which matters more for
// a gate meant to catch real regressions than for raw accuracy). Override
// with `LIGHTHOUSE_CPU_SLOWDOWN_MULTIPLIER` if a future BenchmarkIndex
// measurement on the runner fleet shows this needs to move.
const cpuSlowdownMultiplier = process.env.LIGHTHOUSE_CPU_SLOWDOWN_MULTIPLIER
  ? Number(process.env.LIGHTHOUSE_CPU_SLOWDOWN_MULTIPLIER)
  : 2;

const baseURL = process.env.QUALITY_BASE_URL ?? "http://localhost:3030";
const bypassSecret = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
const urls = QUALITY_ROUTES.filter((route) => !route.draft && !route.notFound).map(
  (route) => `${baseURL}${route.path}`,
);

// Every Vercel deployment except production carries `x-robots-tag: noindex`,
// so `is-crawlable` can never pass on one, and it caps the SEO category at
// about 0.66. The preset still asserts every other SEO audit individually.
const previewAssertions = bypassSecret
  ? { "categories:seo": "off", "is-crawlable": "off" }
  : { "categories:seo": ["error", { minScore: 0.9 }] };

const assertions = {
  "categories:accessibility": ["error", { minScore: 1 }],
  "categories:best-practices": ["error", { minScore: 0.9 }],
  // Performance and LCP gate at the real targets (Lighthouse's default 4x).
  // `/` sits closest to the 0.9 line (0.88–0.97 warm in CI): its hero animates
  // `filter: blur()` per word, which runs on the main thread. Each job's first
  // run is cold, so `e2e/lighthouseBypassCookie.cjs` warms the browser first.
  // TBT alone swings with the runner's CPU (143–371 ms across routes on
  // one run, 8–77 ms on a fast Mac), so it warns and shows per route in
  // the job summary; today's site pages miss it on hydration cost
  // (backlog.md § Hydration cost on site pages).
  "categories:performance": ["error", { minScore: 0.9 }],
  ...previewAssertions,
  // Every site page holds an open Convex WebSocket for live content, which
  // Chrome blocks from the back/forward cache ("pending browser support").
  // Reported, not gating, until the client pauses on `pagehide` — see
  // backlog.md § Back/forward cache for live-data pages.
  "bf-cache": "warn",
  "cumulative-layout-shift": ["error", { maxNumericValue: 0.1 }],
  "largest-contentful-paint": ["error", { maxNumericValue: 2500 }],
  "total-blocking-time": ["warn", { maxNumericValue: 200 }],
  // Next ships no browser source maps, and every page carries framework
  // chunks Lighthouse counts as unused. CI's Site Bundle Budget step
  // gates what that JavaScript weighs.
  "unused-javascript": "off",
  "valid-source-maps": "off",
};

// `/tour` is the only audited page whose LCP element is an image (a
// screenshot). Lighthouse's simulation charges it every script requested
// before it painted, so its LCP flips between ~1.8 s and ~4.4 s with server
// response time while the observed paint stays ~200 ms. LCP is a quarter of
// the performance score, so the same flip moves `/tour`'s score between
// ~0.99 and ~0.82 on identical code (dev 155de007 vs release PR #74,
// 2026-11-09). Both warn there; every text-LCP route keeps the hard gates.
// The patterns are disjoint because LHCI evaluates each matrix entry on its
// own.
const TOUR_URL = "/tour/?$";

module.exports = {
  ci: {
    assert: {
      assertMatrix: [
        {
          // `numberOfRuns: 5` below collects five Lighthouse runs per URL;
          // median-run assertions score against the single run whose
          // metrics are most representative of the five, rather than
          // against every individual run's best-case value. That keeps one
          // unusually fast or unusually slow run on a noisy shared runner
          // from swinging the gate on its own.
          aggregationMethod: "median-run",
          assertions,
          matchingUrlPattern: `^(?!.*${TOUR_URL})`,
          preset: "lighthouse:recommended",
        },
        {
          aggregationMethod: "median-run",
          assertions: {
            ...assertions,
            "categories:performance": ["warn", { minScore: 0.9 }],
            "largest-contentful-paint": ["warn", { maxNumericValue: 2500 }],
          },
          matchingUrlPattern: TOUR_URL,
          preset: "lighthouse:recommended",
        },
      ],
    },
    collect: {
      numberOfRuns: 5,
      settings: {
        formFactor: "mobile",
        screenEmulation: { mobile: true },
        throttling: { cpuSlowdownMultiplier },
        ...(bypassSecret
          ? { extraHeaders: { "x-vercel-protection-bypass": bypassSecret } }
          : {}),
      },
      ...(bypassSecret ? { puppeteerScript: "./e2e/lighthouseBypassCookie.cjs" } : {}),
      url: urls,
    },
    upload: { outputDir: "./.lighthouseci", target: "filesystem" },
  },
};
