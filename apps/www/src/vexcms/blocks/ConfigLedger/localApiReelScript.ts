import type { ReelScript } from "~/components/console/reelEngine"

/**
 * The Local API reel's script — PROC 01's demo: a Convex query that calls
 * the Local API (`~/vexcms/api`), then its live result updating after a
 * save. Reel scripts are component-computed, never a field (Decision 4):
 * this stays valid TypeScript at every frame, matching the CLI and the
 * real `~/vexcms/api` import path (PROMPT Part C item 13).
 *
 * The "You write" pane (pane 0) reveals in four syntax-valid stages, each
 * a staged fade-in (no caret, no per-character typing — developer review
 * 2026-12-20). Pane 0's `init` pre-reserves the ENTIRE finished file as
 * invisible (`pending`) placeholder lines from frame 0, in their final
 * position — every reveal step is a `replaceAt` (`rewindFade: true`,
 * never an `insertAt`/push), so a reveal never inserts/shifts a sibling
 * (no reflow/pop, developer review 2026-12-20 round 2). A run of `group:
 * true` steps fades its lines in as one simultaneous bunch instead of
 * rippling line by line; the `wait` on a bunch's last step is what holds
 * before the next bunch starts.
 *
 * The find() call's closing `    })`, the handler's `  },`, and the
 * query's `})` are a trailing *closer group* (`closeupShift`/
 * `closeupRevealed`, `renderReelLines`'s grouping — the same scheme
 * `HomeHero/pipelineData.ts` uses for its brace step-down): they sit
 * directly under the last-revealed body line and step down — one grouped
 * `transform: translateY`, not a reflow — as each later bunch reveals more
 * of the call's body above them (developer review 2026-12-21, rejecting a
 * pre-reserved-gap approach that left a visible blank gap between the
 * opener and a closer sitting at its final, untransformed position).
 * `closeupShift: 8` is the call's full body — `return await find({`
 * through `limit: 3,` (8 lines) — so stage 1, which reveals none of it
 * yet, only has the handler's OWN two closers (`  },`/`})`) in the group;
 * the find-close (`    })`) joins the group in stage 2, once the find()
 * call it closes actually exists (developer review 2026-12-22: `return
 * await find({` had been landing in stage 1 alongside the skeleton —
 * moved to stage 2, where it belongs with the call's first two
 * arguments). Re-touching the group's `closeupRevealed` at each later
 * stage is a `quiet` step (no `fade`) for lines already on screen: only
 * the group wrapper's own transform should animate, not a re-fade of
 * settled text.
 *
 * 1. The skeleton — both imports and the query/handler shell with an
 *    EMPTY handler body (`handler: async (ctx) => {` with its own two
 *    closers directly beneath it, nothing revealed between them yet) —
 *    already valid TypeScript on its own.
 * 2. The find() call opens: `return await find({`, `ctx,`, and
 *    `collection: "posts",` fade in as one bunch — the closer group
 *    gains the find-close line and steps down by those 3 new body lines.
 * 3. The `withIndex` block lands inside the same call, all in one
 *    simultaneous reveal; the closer group steps down by its 4 lines.
 * 4. `limit: 3,` lands last, its own stage; the closer group settles to
 *    its final resting position (no further transform).
 *
 * The `useQuery` pane (pane 1, CH 07) is unchanged: its lines were never
 * typed (no `typed`/`fade` flag — an instant flash reveal) and it isn't
 * pre-reserved (it only ever grows downward), so it keeps today's
 * behaviour exactly.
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
          { code: 'import { find } from "~/vexcms/api"', pending: true },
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
      // Stage 1 — the skeleton: both imports, the query/handler shell, and
      // the handler's own two closers directly beneath it — an empty
      // handler is already valid TypeScript on its own. `closeupShift: 8`
      // is the call's full body (`return await find({` through
      // `limit: 3,`); none of it is revealed yet (`closeupRevealed: 0`).
      { code: 'import { find } from "~/vexcms/api"', fade: true, pane: 0, replaceAt: 0, rewindFade: true, group: true },
      { code: 'import { query } from "./_generated/server"', fade: true, pane: 0, replaceAt: 1, rewindFade: true, group: true },
      { code: "", fade: true, pane: 0, replaceAt: 2, rewindFade: true, group: true },
      { code: "export const published = query({", fade: true, pane: 0, replaceAt: 3, rewindFade: true, group: true },
      { code: "  handler: async (ctx) => {", fade: true, pane: 0, replaceAt: 4, rewindFade: true, group: true },
      { closeupRevealed: 0, closeupShift: 8, code: "  },", fade: true, pane: 0, replaceAt: 14, rewindFade: true, group: true },
      { closeupRevealed: 0, closeupShift: 8, code: "})", fade: true, pane: 0, replaceAt: 15, rewindFade: true, wait: 1800 },

      // Stage 2 — the find() call opens: its own line, `ctx`, and the
      // collection, all at once; the find-close joins the closer group
      // (now 3 lines) and the group steps down by those 3 body lines.
      { code: "    return await find({", fade: true, pane: 0, replaceAt: 5, rewindFade: true, group: true },
      { code: "      ctx,", fade: true, pane: 0, replaceAt: 6, rewindFade: true, group: true },
      { code: '      collection: "posts",', fade: true, pane: 0, replaceAt: 7, rewindFade: true, group: true },
      { closeupRevealed: 3, closeupShift: 8, code: "    })", fade: true, pane: 0, replaceAt: 13, rewindFade: true, group: true },
      { closeupRevealed: 3, closeupShift: 8, code: "  },", pane: 0, quiet: true, replaceAt: 14, rewindFade: true, group: true },
      { closeupRevealed: 3, closeupShift: 8, code: "})", pane: 0, quiet: true, replaceAt: 15, rewindFade: true, wait: 1400 },

      // Stage 3 — the withIndex block lands inside the same call, all at
      // once; the closer group steps down by its 4 lines.
      { code: "      withIndex: {", fade: true, pane: 0, replaceAt: 8, rewindFade: true, group: true },
      { code: '        name: "by_status",', fade: true, pane: 0, replaceAt: 9, rewindFade: true, group: true },
      { code: '        range: (q) => q.eq("status", "published"),', fade: true, pane: 0, replaceAt: 10, rewindFade: true, group: true },
      { code: "      },", fade: true, pane: 0, replaceAt: 11, rewindFade: true, group: true },
      { closeupRevealed: 7, closeupShift: 8, code: "    })", pane: 0, quiet: true, replaceAt: 13, rewindFade: true, group: true },
      { closeupRevealed: 7, closeupShift: 8, code: "  },", pane: 0, quiet: true, replaceAt: 14, rewindFade: true, group: true },
      { closeupRevealed: 7, closeupShift: 8, code: "})", pane: 0, quiet: true, replaceAt: 15, rewindFade: true, wait: 1400 },

      // Stage 4 — limit: 3, lands last, its own stage; the closer group
      // settles to its final resting position (shift 0).
      { code: "      limit: 3,", fade: true, pane: 0, replaceAt: 12, rewindFade: true, group: true },
      { closeupRevealed: 8, closeupShift: 8, code: "    })", pane: 0, quiet: true, replaceAt: 13, rewindFade: true, group: true },
      { closeupRevealed: 8, closeupShift: 8, code: "  },", pane: 0, quiet: true, replaceAt: 14, rewindFade: true, group: true },
      { closeupRevealed: 8, closeupShift: 8, code: "})", pane: 0, quiet: true, replaceAt: 15, rewindFade: true, wait: 1400 },

      // CH 07 — the whole result block (`[`, its 3 rows, `]`) fades in as
      // one simultaneous bunch, CH06-style opacity fade (`fade: true`,
      // same duration/curve as CH06's stages — developer review
      // 2026-12-22 round 3; round 2 had this as one grouped instant
      // flash, before the developer asked for a true fade-in instead).
      // The later live update is unchanged: a lone row swap (flash
      // reveal), not part of the bunch.
      { code: "[", fade: true, pane: 1, group: true },
      { code: '  { title: "Shipping the alpha", status: "published", featured: true },', fade: true, pane: 1, group: true },
      { code: '  { title: "Field types, explained", status: "published", featured: false },', fade: true, pane: 1, group: true },
      { code: '  { title: "Why Convex", status: "published", featured: false },', fade: true, pane: 1, group: true },
      { code: "]", fade: true, pane: 1, wait: 1600 },
      { code: '  { title: "Twenty field types, explained", status: "published", featured: false },', pane: 1, replaceAt: 2 },
    ],
  }
}
