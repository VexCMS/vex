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
 * Get the files once and commit them to apps/www/src/fonts/:
 *   npm pack @fontsource-variable/archivo @fontsource-variable/martian-mono
 *   then copy from each package's files/ folder the latin and latin-ext woff2
 *   files that carry the wdth axis, e.g.
 *     archivo-latin-wdth-normal.woff2, archivo-latin-ext-wdth-normal.woff2
 *     martian-mono-latin-wdth-normal.woff2, martian-mono-latin-ext-wdth-normal.woff2
 *   (check the exact file names in the package you download). Both families
 *   are SIL OFL 1.1; keep each OFL.txt next to its files.
 *
 * Then in layout.tsx add `${archivo.variable} ${martianMono.variable}` to the
 * <html> className next to GeistSans.variable and GeistMono.variable.
 * globals.css reads --font-archivo and --font-martian-mono.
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
    { path: "../fonts/archivo-latin-wdth-normal.woff2", weight: "100 900", style: "normal" },
    { path: "../fonts/archivo-latin-ext-wdth-normal.woff2", weight: "100 900", style: "normal" },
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
    { path: "../fonts/martian-mono-latin-wdth-normal.woff2", weight: "100 800", style: "normal" },
    { path: "../fonts/martian-mono-latin-ext-wdth-normal.woff2", weight: "100 800", style: "normal" },
  ],
});
