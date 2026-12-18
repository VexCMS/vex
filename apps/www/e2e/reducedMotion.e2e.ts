import { expect, test } from "@playwright/test";

import { settlePage } from "./settlePage";

/**
 * Decision/Edge case: "Reduced motion" — reels and the home rail must render
 * their finished state immediately under `prefers-reduced-motion: reduce`,
 * with no typing animation, no marquee and no flash while the page settles.
 */
test.use({ reducedMotion: "reduce" });

test("home reels show the finished file immediately under reduced motion", async ({ page }) => {
  await page.goto("/");
  await settlePage({ page });

  const reels = page.locator("[data-reel]");
  const count = await reels.count();
  expect(count).toBeGreaterThan(0);

  for (let i = 0; i < count; i += 1) {
    const reel = reels.nth(i);
    // Under reduced motion the engine settles straight to the idle/ended
    // state: the control reads "Replay", never "Pause" (which only shows
    // while actively playing/typing).
    await expect(reel.getByRole("button", { name: /Replay/i })).toBeVisible();
    // No character-by-character typing caret/cursor should be present.
    await expect(reel.locator("[data-typing], .typing, [data-cursor]")).toHaveCount(0);
  }
});

test("home rail never shows the mid-regeneration state under reduced motion", async ({ page }) => {
  await page.goto("/");
  await settlePage({ page });

  const rail = page.locator("[data-rail]");
  await expect(rail).toBeVisible();
  // Give the hero's IntersectionObserver-driven playback a moment to prove
  // it never starts: the status slot must stay on its settled label, not
  // flash through "regenerating".
  await page.waitForTimeout(1500);
  await expect(rail).not.toContainText("regenerating");
});
