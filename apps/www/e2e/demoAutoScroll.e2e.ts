import { expect, test } from "@playwright/test";

import { settlePage } from "./settlePage";

/**
 * Regression guard: CH 04 (the home hero's `vex dev` terminal) must keep
 * following its own newest printed line as the loop runs — this exact
 * behavior has silently broken twice before (a `flex-basis`/`min-h-0`
 * interaction, then a `col-reverse` experiment, then an auto-scroll hook
 * rewrite that false-positived a user override on the very first scroll
 * attempt — developer reports 2026-12-18 through 2026-12-20), each time
 * with no test catching it before a developer noticed lines scrolling out
 * of view. Cheap and specific: once the terminal has printed enough to
 * overflow its own fixed height, its `scrollTop` must sit at the pane's
 * own max (`scrollHeight - clientHeight`), not stuck at 0.
 */
for (const width of [1280, 390] as const) {
  test(`home hero's CH 04 terminal keeps the newest line in view at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await settlePage({ page });

    const terminal = page.locator('[aria-label="vex dev terminal output"]');
    await expect(terminal).toBeVisible();

    // Waits for the terminal to genuinely overflow (more than one saved
    // field's worth of lines) before asserting — a pane with nothing to
    // scroll yet is trivially "at the bottom".
    await page.waitForFunction(() => {
      const element = document.querySelector('[aria-label="vex dev terminal output"]');
      return !!element && element.scrollHeight - element.clientHeight > 20;
    }, { timeout: 20_000 });

    // The scroll itself eases (smooth), so give it a beat to settle before
    // reading a steady-state position.
    await page.waitForTimeout(500);

    const { atMax, clientHeight, scrollHeight, scrollTop } = await terminal.evaluate((element) => ({
      atMax: Math.abs(element.scrollTop - (element.scrollHeight - element.clientHeight)) < 3,
      clientHeight: element.clientHeight,
      scrollHeight: element.scrollHeight,
      scrollTop: element.scrollTop,
    }));

    expect({ atMax, clientHeight, scrollHeight, scrollTop }).toMatchObject({ atMax: true });
  });
}
