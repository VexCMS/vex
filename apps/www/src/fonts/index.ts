/*
 * Brand v2 fonts (round 6): Archivo (display) and Martian Mono (labels and
 * readouts) join Geist and Geist Mono.
 *
 * Why next/font/local with vendored files: apps/www/src/app/layout.tsx avoids
 * next/font/google (Google Fonts can serve extensionless URLs that break
 * Turbopack builds, vercel/next.js#99114) and avoids hand-written
 * node_modules paths (they break when a workspace hoists the package). Files
 * committed inside the app avoid both, and next/font/local still gives
 * self-hosting, preload control and a metric-matched fallback (no layout
 * shift while the font loads).
 *
 * The files were fetched once from `@fontsource-variable/archivo` and
 * `@fontsource-variable/martian-mono` (`npm pack`, then the latin and
 * latin-ext woff2 files that carry the wdth axis copied out of each
 * package's `files/` folder) and committed to this directory. Both families
 * are SIL OFL 1.1; each package's `LICENSE` is kept alongside its files as
 * `<family>-OFL.txt`.
 */
import localFont from "next/font/local";

export const archivo = localFont({
  variable: "--font-archivo",
  display: "swap",
  // Headlines sit above the fold on every page, so this one is preloaded.
  preload: true,
  adjustFontFallback: "Arial",
  declarations: [{ prop: "font-stretch", value: "62% 125%" }],
  src: [
    { path: "./archivo-latin-wdth-normal.woff2", weight: "100 900", style: "normal" },
    { path: "./archivo-latin-ext-wdth-normal.woff2", weight: "100 900", style: "normal" },
  ],
});

export const martianMono = localFont({
  variable: "--font-martian-mono",
  display: "swap",
  // Labels are small and the fallback (Geist Mono) is close, so no preload.
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: "font-stretch", value: "75% 112.5%" }],
  src: [
    { path: "./martian-mono-latin-wdth-normal.woff2", weight: "100 800", style: "normal" },
    { path: "./martian-mono-latin-ext-wdth-normal.woff2", weight: "100 800", style: "normal" },
  ],
});
