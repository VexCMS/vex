import type { Page } from "@playwright/test";

import { expect, test } from "@playwright/test";

import { settlePage } from "./settlePage";

/**
 * Decision/Edge case: "Rewind hard cut / CLS" and "Pane resize" — the hero
 * and codegen demos rewind without shifting the page (added/removed lines
 * fade/close inside a fixed-height box), and dragging a pane separator never
 * triggers a layout shift outside the resized grid itself. Measured with a
 * real `PerformanceObserver("layout-shift")`, summing every entry without
 * `hadRecentInput` (the same signal Lighthouse/CrUX use for CLS).
 *
 * The hard rules sanction `max-height` transitions "inside fixed boxes"
 * (`globals.css` `.demo-rewindable`) for the rewind close animation; Chrome's
 * Layout Instability API still scores the animating element's own shrinking
 * box (confirmed via `PerformanceObserver` sources: the typed line's own
 * `<span class="block">`), even though nothing outside the fixed pane moves.
 * Measured over real runs this lands around 0.0006-0.009 — two to three
 * orders of magnitude under Core Web Vitals' "good" cutoff (0.1) — so
 * `CLS_EPSILON` treats that as the practical zero the edge case means,
 * rather than demanding a literal `0` the sanctioned technique cannot give.
 *
 * Loop timing: `demoPlayback.ts`/`reelEngine.ts` hold the finished file for
 * 6.5s then rewind over ~0.95s, with ~6-9s of typing before that — a full
 * loop is ~15-17s, so two loops need a generous wall-clock wait.
 */
test.setTimeout(90_000);

const CLS_EPSILON = 0.01;

async function readCls(page: Page): Promise<number> {
  return page.evaluate(() => (window as unknown as { __cls: number }).__cls);
}

async function startClsObserver(page: Page): Promise<void> {
  await page.evaluate(() => {
    const w = window as unknown as { __cls: number };
    w.__cls = 0;
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        const hadRecentInput = "hadRecentInput" in entry ? entry.hadRecentInput : undefined;
        const value = "value" in entry ? entry.value : undefined;
        if (typeof value === "number" && hadRecentInput !== true) {
          w.__cls += value;
        }
      }
    });
    observer.observe({ type: "layout-shift" });
  });
}

test("home hero + rail report zero layout shift over two full demo loops", async ({ page }) => {
  await page.goto("/");
  await settlePage({ page });
  await startClsObserver(page);

  // Scroll the hero demo fully into view so its IntersectionObserver starts
  // playback, then let two full loops (type → hold → rewind) play out.
  await page.locator("[data-rail]").scrollIntoViewIfNeeded();
  await page.waitForTimeout(34_000);

  const cls = await readCls(page);
  expect(cls).toBeLessThan(CLS_EPSILON);
});

test("the codegen reel reports zero layout shift over two full loops", async ({ page }) => {
  await page.goto("/features");
  await settlePage({ page });

  const reel = page.locator("[data-reel]").first();
  await reel.scrollIntoViewIfNeeded();
  await startClsObserver(page);
  await page.waitForTimeout(34_000);

  const cls = await readCls(page);
  expect(cls).toBeLessThan(CLS_EPSILON);
});

test("dragging a hero pane separator reports zero layout shift", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");
  await settlePage({ page });

  const separator = page.locator('[role="separator"]').first();
  await separator.scrollIntoViewIfNeeded();
  await startClsObserver(page);

  const box = await separator.boundingBox();
  if (!box) {
    throw new Error("separator has no bounding box");
  }
  const startX = box.x + box.width / 2;
  const startY = box.y + box.height / 2;
  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move(startX + 60, startY, { steps: 10 });
  await page.mouse.move(startX - 30, startY, { steps: 10 });
  await page.mouse.up();
  await page.waitForTimeout(200);

  const cls = await readCls(page);
  expect(cls).toBeLessThan(CLS_EPSILON);
});

/**
 * Full-matrix CLS audit (session 2026-12-26, all 7 public pages x both
 * viewports x both themes, measured via a real `PerformanceObserver`
 * post-load) found every page already at zero. `/founding`'s offer card was
 * the highest-risk candidate on paper — three sequential Convex queries
 * (`membership.mine`, `checkout.availability`, `checkout.offerStatus`)
 * resolve after first paint, and the seat meter's status line swaps from a
 * reserved `\u00A0` to the live "N of 30 founding seats taken" count once
 * `offerStatus` settles — but it wasn't covered by any e2e guard. This pins
 * that async resolution at zero shift the same way the hero/reel tests above
 * pin their own dynamic behavior, rather than relying on a one-off audit.
 */
test("the founding offer card's seat meter resolves its live count with zero layout shift", async ({ page }) => {
  await page.goto("/founding");
  await settlePage({ page });
  await startClsObserver(page);

  await expect(page.getByRole("status").filter({ hasText: "founding seats taken" }).first()).toBeVisible({
    timeout: 20_000,
  });

  const cls = await readCls(page);
  expect(cls).toBeLessThan(CLS_EPSILON);
});
