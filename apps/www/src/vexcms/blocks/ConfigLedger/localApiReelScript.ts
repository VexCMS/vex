import type { ReelScript } from "~/components/console/reelEngine"

/**
 * The Local API reel's script — PROC 01's demo: a Convex query that calls
 * the Local API (`~/vexcms/api`), then its live result updating after a
 * save. Reel scripts are component-computed, never a field (Decision 4):
 * this stays valid TypeScript at every frame, matching the CLI and the
 * real `~/vexcms/api` import path (PROMPT Part C item 13).
 *
 * @param channelLocal - The "You write" pane's CH tag, from the block's
 *   `channelLocal` field.
 * @param channelResult - The `useQuery` pane's CH tag, from the block's
 *   `channelResult` field.
 */
export function buildLocalApiReelScript(channelLocal: string, channelResult: string): ReelScript {
  return {
    caption:
      "A Convex query that calls the Local API, then its live result. An editor saves, and the new result is pushed to the page.",
    loop: true,
    panes: [
      { channel: channelLocal, file: "convex/posts.ts", heightPx: 260, label: "You write" },
      { channel: channelResult, end: "live", file: "api.posts.published", heightPx: 150, label: "useQuery" },
    ],
    steps: [
      { code: 'import { find } from "~/vexcms/api"', pane: 0, typed: true },
      { code: 'import { query } from "./_generated/server"', pane: 0, typed: true },
      { code: "", pane: 0 },
      { code: "export const published = query({", pane: 0, typed: true },
      { code: "  handler: async (ctx) => {", pane: 0, typed: true },
      { code: "    return await find({", pane: 0, typed: true },
      { code: "      ctx,", pane: 0, typed: true },
      { code: '      collection: "posts",', pane: 0, typed: true },
      { code: "      withIndex: {", pane: 0, typed: true },
      { code: '        name: "by_status",', pane: 0, typed: true },
      { code: '        range: (q) => q.eq("status", "published"),', pane: 0, typed: true },
      { code: "      },", pane: 0 },
      { code: "      limit: 3,", pane: 0, typed: true },
      { code: "    })", pane: 0 },
      { code: "  },", pane: 0 },
      { code: "})", pane: 0, wait: 700 },
      { code: "[", pane: 1 },
      { code: '  { title: "Shipping the alpha", status: "published", featured: true },', pane: 1 },
      { code: '  { title: "Field types, explained", status: "published", featured: false },', pane: 1 },
      { code: '  { title: "Why Convex", status: "published", featured: false },', pane: 1 },
      { code: "]", pane: 1, wait: 1600 },
      { code: '  { title: "Twenty field types, explained", status: "published", featured: false },', pane: 1, replaceAt: 2 },
      { code: "// saved in the admin · pushed to every subscriber", pane: 1 },
    ],
  }
}
