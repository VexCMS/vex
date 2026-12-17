import type { Locator, Page } from "@playwright/test";

import { expect, test } from "@playwright/test";

import { settlePage } from "./settlePage";

/**
 * Decision/Edge case: keyboard reaches the demo's Pause controls, both pane
 * separators and the install-command package-manager picker, every stop
 * leaving a visible focus ring (`focus-visible` never suppressed).
 *
 * Reaches each target by real `Tab` traversal (not `.focus()`, which
 * Chromium does not treat as keyboard modality) so `:focus-visible`
 * actually engages, the same way a keyboard-only visitor would land on it.
 */

const MAX_TAB_STOPS = 200;

async function tabTo(page: Page, target: Locator): Promise<void> {
  for (let i = 0; i < MAX_TAB_STOPS; i += 1) {
    await page.keyboard.press("Tab");
    const isTarget = await target.evaluate((element) => element === document.activeElement);
    if (isTarget) {
      return;
    }
  }
  throw new Error("Tab traversal never reached the target element");
}

async function expectVisibleFocusRing(locator: Locator): Promise<void> {
  await expect(locator).toBeFocused();
  const outline = await locator.evaluate((element) => {
    const style = getComputedStyle(element);
    return { boxShadow: style.boxShadow, outlineStyle: style.outlineStyle, outlineWidth: style.outlineWidth };
  });
  const hasOutline = outline.outlineStyle !== "none" && outline.outlineWidth !== "0px";
  const hasBoxShadow = outline.boxShadow !== "none";
  expect(hasOutline || hasBoxShadow).toBe(true);
}

test("keyboard reaches a reel's Pause control with visible focus", async ({ page }) => {
  await page.goto("/");
  await settlePage({ page });

  const pauseButton = page.locator("[data-reel]").first().getByRole("button").first();
  await tabTo(page, pauseButton);
  await expectVisibleFocusRing(pauseButton);
});

test("keyboard reaches both hero pane separators with visible focus and operates them", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");
  await settlePage({ page });

  const separators = page.locator('[role="separator"]');
  const count = await separators.count();
  expect(count).toBeGreaterThanOrEqual(2);

  for (let i = 0; i < count; i += 1) {
    const separator = separators.nth(i);
    const unfocusedBackground = await separator.evaluate(
      (element) => getComputedStyle(element).backgroundColor,
    );
    await tabTo(page, separator);
    const focusedBackground = await separator.evaluate(
      (element) => getComputedStyle(element).backgroundColor,
    );
    expect(focusedBackground).not.toBe(unfocusedBackground);
    const before = await separator.getAttribute("aria-valuenow");
    await page.keyboard.press("ArrowRight");
    let after = await separator.getAttribute("aria-valuenow");
    if (after === before) {
      // One side of this separator may already sit at its minimum pane
      // width, clamping that direction to a no-op; the other direction
      // must still move it.
      await page.keyboard.press("ArrowLeft");
      await page.keyboard.press("ArrowLeft");
      after = await separator.getAttribute("aria-valuenow");
    }
    expect(after).not.toBe(before);
    await page.keyboard.press("Home");
  }
});

test("keyboard reaches the install command's package-manager picker with visible focus", async ({ page }) => {
  await page.goto("/");
  await settlePage({ page });

  const picker = page.getByLabel("Package manager").first();
  await tabTo(page, picker);
  await expectVisibleFocusRing(picker);
});
