import { Blob as NodeBlob } from "node:buffer";
import { afterAll, beforeAll, vi } from "vitest";

import { highlightCode } from "./highlight";
import { highlightCodeInBrowser } from "./highlightClient";

describe("highlightCodeInBrowser", () => {
  // jsdom's `Blob` has no `.stream()`; the server highlighter path runs in
  // Node and needs the real one.
  beforeAll(() => {
    vi.stubGlobal("Blob", NodeBlob);
  });

  afterAll(() => {
    vi.unstubAllGlobals();
  });

  // The browser path runs when live content misses the server-built highlight
  // map (live preview, or an ISR page whose document changed since render). A
  // divergence there would ship different colours than the server pass.
  //
  // Both calls cold-start Shiki (grammar, theme and engine load). Alone that
  // takes ~150ms; under `pnpm test`'s parallel turbo run it passed 5000ms
  // (2026-12-02), the same contention the `convex` project's 15s timeout covers.
  it(
    "matches the server highlighter and carries no literal colour — only --shiki-* variable references",
    { timeout: 15_000 },
    async () => {
      const props = {
        code: "// gate it however you like\nexport const answer = 42\n",
        language: "ts" as const,
      };

      const browser = await highlightCodeInBrowser(props);

      expect(browser).toBe(await highlightCode(props));
      expect(browser).toContain("var(--shiki-token-comment)");
      expect(browser).toContain("var(--shiki-token-keyword)");
      expect(browser).not.toMatch(/#[0-9a-fA-F]{3,6}\b/);
      expect(browser).not.toMatch(/\brgb\(/);
    }
  );
});
