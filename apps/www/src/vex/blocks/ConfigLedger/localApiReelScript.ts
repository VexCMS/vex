import type { ReelScript } from "~/components/console/reelEngine"

/**
 * The Local API reel's script — PROC 01's demo: a Convex query that calls
 * the Local API, then its live result updating after a save.
 *
 * Pane 0 ("You write") reveals in four syntax-valid stages, each a staged
 * fade-in (no typing caret): the skeleton, then the `find()` call's body
 * revealing in three more bunches. Its trailing closer lines form a
 * grouped `transform: translateY` that steps down as each bunch reveals
 * more of the call's body above them, instead of reflowing.
 *
 * Pane 1 (`useQuery`, CH 07) is unchanged: an instant flash reveal that
 * only ever grows downward.
 */
export function buildLocalApiReelScript(channelLocal: string, channelResult: string): ReelScript {
  return {
    caption:
      "A Convex query that calls the Local API, then its live result. An editor saves, and the new result is pushed to the page.",
    loop: true,
    panes: [
      {
        channel: channelLocal,
        file: "convex/posts.ts",
        heightPx: 260,
        label: "You write",
        init: [
          { code: 'import { find } from "~/vex/api"', pending: true },
          { code: 'import { query } from "./_generated/server"', pending: true },
          { code: "", pending: true },
          { code: "export const published = query({", pending: true },
          { code: "  handler: async (ctx) => {", pending: true },
          { code: "    return await find({", pending: true },
          { code: "      ctx,", pending: true },
          { code: '      collection: "posts",', pending: true },
          { code: "      withIndex: {", pending: true },
          { code: '        name: "by_status",', pending: true },
          { code: '        range: (q) => q.eq("status", "published"),', pending: true },
          { code: "      },", pending: true },
          { code: "      limit: 3,", pending: true },
          { code: "    })", pending: true },
          { code: "  },", pending: true },
          { code: "})", pending: true },
        ],
      },
      { channel: channelResult, end: "live", file: "api.posts.published", heightPx: 150, label: "useQuery" },
    ],
    steps: [
      // Stage 1 — skeleton: both imports, the query/handler shell, and the
      // handler's two closers; an empty handler is already valid TypeScript.
      { code: 'import { find } from "~/vex/api"', fade: true, pane: 0, replaceAt: 0, rewindFade: true, group: true },
      { code: 'import { query } from "./_generated/server"', fade: true, pane: 0, replaceAt: 1, rewindFade: true, group: true },
      { code: "", fade: true, pane: 0, replaceAt: 2, rewindFade: true, group: true },
      { code: "export const published = query({", fade: true, pane: 0, replaceAt: 3, rewindFade: true, group: true },
      { code: "  handler: async (ctx) => {", fade: true, pane: 0, replaceAt: 4, rewindFade: true, group: true },
      { closeupRevealed: 0, closeupShift: 8, code: "  },", fade: true, pane: 0, replaceAt: 14, rewindFade: true, group: true },
      { closeupRevealed: 0, closeupShift: 8, code: "})", fade: true, pane: 0, replaceAt: 15, rewindFade: true, wait: 1800 },

      // Stage 2 — the find() call opens; the closer group steps down by 3 lines.
      { code: "    return await find({", fade: true, pane: 0, replaceAt: 5, rewindFade: true, group: true },
      { code: "      ctx,", fade: true, pane: 0, replaceAt: 6, rewindFade: true, group: true },
      { code: '      collection: "posts",', fade: true, pane: 0, replaceAt: 7, rewindFade: true, group: true },
      { closeupRevealed: 3, closeupShift: 8, code: "    })", fade: true, pane: 0, replaceAt: 13, rewindFade: true, group: true },
      { closeupRevealed: 3, closeupShift: 8, code: "  },", pane: 0, quiet: true, replaceAt: 14, rewindFade: true, group: true },
      { closeupRevealed: 3, closeupShift: 8, code: "})", pane: 0, quiet: true, replaceAt: 15, rewindFade: true, wait: 1400 },

      // Stage 3 — the withIndex block lands at once; group steps down by 4 lines.
      { code: "      withIndex: {", fade: true, pane: 0, replaceAt: 8, rewindFade: true, group: true },
      { code: '        name: "by_status",', fade: true, pane: 0, replaceAt: 9, rewindFade: true, group: true },
      { code: '        range: (q) => q.eq("status", "published"),', fade: true, pane: 0, replaceAt: 10, rewindFade: true, group: true },
      { code: "      },", fade: true, pane: 0, replaceAt: 11, rewindFade: true, group: true },
      { closeupRevealed: 7, closeupShift: 8, code: "    })", pane: 0, quiet: true, replaceAt: 13, rewindFade: true, group: true },
      { closeupRevealed: 7, closeupShift: 8, code: "  },", pane: 0, quiet: true, replaceAt: 14, rewindFade: true, group: true },
      { closeupRevealed: 7, closeupShift: 8, code: "})", pane: 0, quiet: true, replaceAt: 15, rewindFade: true, wait: 1400 },

      // Stage 4 — limit: 3 lands last; closer group settles to its final position.
      { code: "      limit: 3,", fade: true, pane: 0, replaceAt: 12, rewindFade: true, group: true },
      { closeupRevealed: 8, closeupShift: 8, code: "    })", pane: 0, quiet: true, replaceAt: 13, rewindFade: true, group: true },
      { closeupRevealed: 8, closeupShift: 8, code: "  },", pane: 0, quiet: true, replaceAt: 14, rewindFade: true, group: true },
      { closeupRevealed: 8, closeupShift: 8, code: "})", pane: 0, quiet: true, replaceAt: 15, rewindFade: true, wait: 1400 },

      // CH 07 — the whole result block fades in as one bunch; the later
      // live update is a lone row swap, not part of the bunch.
      { code: "[", fade: true, pane: 1, group: true },
      { code: '  { title: "Shipping the alpha", status: "published", featured: true },', fade: true, pane: 1, group: true },
      { code: '  { title: "Field types, explained", status: "published", featured: false },', fade: true, pane: 1, group: true },
      { code: '  { title: "Why Convex", status: "published", featured: false },', fade: true, pane: 1, group: true },
      { code: "]", fade: true, pane: 1, wait: 1600 },
      { code: '  { title: "Twenty field types, explained", status: "published", featured: false },', pane: 1, replaceAt: 2 },
    ],
  }
}
