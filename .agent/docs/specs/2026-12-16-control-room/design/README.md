# VexCMS · Control Room: hand-off for the coding agent

This folder holds everything the coding agent needs to rebuild vexcms.dev and restyle the admin in the Control Room direction, which is now the VexCMS brand.

**Start with `PROMPT.md`.** It's the single hand-off. It covers every direction the owner has given across rounds 1–6, says which earlier decisions are replaced, and lists the investigations and screenshots to send back. Then read `brand/BRAND.md`, the brand's source of truth for the site, the admin, the docs and the agent harness.

## What's here

| Path | What it is |
|---|---|
| `PROMPT.md` | The task. Parts A–F: brand system, site rebuild, copy edits, demo behaviour, admin pass, investigations and backlog. Then the checks, and what to report. |
| `brand/BRAND.md` | Essence, voice, symbol, colour, type, console parts, motion, admin, accessibility. |
| `brand/globals.css` | Drop-in replacement for `apps/www/src/app/globals.css` (Tailwind v4 is configured here; every change is marked `R6`). |
| `brand/fonts.ts` | `next/font/local` setup for Archivo and Martian Mono, and where to get the files. |
| `brand/theme-preset.ts` | The "Control × Ember" theme preset for `seed.ts`. |
| `brand/symbols/` | `current-mark.svg`, `trace/` (the Trace refinements and Trace-in-Key versions, with `preview.png`), `round-1/` (the first seven candidates, with `NOTES.md`). |
| `reference/mission-control.html` | The Control Room site reference: Home and Features, desktop and phone, running. Its "For the build" section ends with a "Behaviour the blocks must keep" table. |
| `reference/brand.html` | The brand page. |
| `reference/admin.html` | The admin pass, screen by screen. |
| `reference/live-wire-rounds-1-5.html` | The earlier reference: Roadmap, Founding (every checkout state), Services, the audit of the old site, and the round-by-round changes. Use it for those pages' content, restyled with the Control Room parts. |
| `reference/redesign.js`, `redesign.css`, `mission-control.css`, `brand.css`, `admin.css` | What the reference pages load. `redesign.js` holds every composition and demo engine. |
| `FIELD-RENDERS.md` | How each field type renders in the real admin, from source and the live site. |
| `admin-reference/` | Screenshots of the live admin. |
| `history/README-rounds-1-5.md` | The earlier rounds' notes, for the record. `PROMPT.md` wins where they differ. |

## Viewing the reference

Open the `.html` files in `reference/` straight from disk in a desktop browser. The fonts load from Google Fonts. Each page has Theme (dark or light), Motion (on or reduced) and, where there are frames, Zoom controls along the top.

## Open decisions for the owner

- **Symbol:** T2 or C1 for the Trace; K4 or the plain Key for the favicon. `BrandMark` stays on the legacy mark until the owner confirms.
- **Hero shader:** whether the quiet hero shader from rounds 2–4 stays in the Control Room design.
- **Fonts in new projects:** whether Archivo and Martian Mono also ship in projects scaffolded by `create-vexcms`, or only on vexcms.dev.
