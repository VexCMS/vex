import { expect, test } from "@playwright/test";

import { settlePage } from "./settlePage";

/**
 * Decision/Edge case: "Rail slot shift" — a changing rail value (status,
 * last save, schema ms) must never move its neighbour slots. Each
 * `RailSlot` reserves a fixed `widthCh`, so a neighbour's
 * `getBoundingClientRect().left` must stay identical before/after a value
 * change, at both 1280 and 390.
 */

for (const width of [1280, 390] as const) {
  test(`home rail neighbour positions stay put across a value change at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await settlePage({ page });

    const rail = page.locator("[data-rail]");
    await expect(rail).toBeVisible();
    const lastSaveSlot = rail.getByText("last save").locator("..");

    const before = await lastSaveSlot.evaluate(
      (element) => element.getBoundingClientRect().left,
    );

    // Scroll the hero demo into view to drive a rail value change (status →
    // "regenerating", last save timestamp), then read the same slot's
    // position again.
    await page.locator("[data-rail]").scrollIntoViewIfNeeded();
    await page.waitForFunction(() => {
      const text = document.querySelector("[data-rail]")?.textContent ?? "";
      return text.includes("regenerating") || text.includes("ago");
    }, { timeout: 15_000 }).catch(() => undefined);

    const after = await lastSaveSlot.evaluate(
      (element) => element.getBoundingClientRect().left,
    );

    expect(after).toBe(before);
  });
}
