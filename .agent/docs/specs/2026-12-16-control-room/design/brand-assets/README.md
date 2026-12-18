# VexCMS brand assets: the Trace and the Key (A2, stroke 2.5)

The owner has picked the new mark. It replaces the old single-stroke V everywhere: favicons, the site header and footer, the admin sidebar, the brand page downloads, social images, the README and the docs.

- **The Trace** is the main symbol. The V is drawn as one telemetry trace: flat in, down into the V, flat out. It uses the A2 arms and a 2.5 stroke.
- **The Key** is the same trace cut through a square tile, like a lit console key. It's the favicon, app icon and avatar, because a filled shape holds its weight at 16 px.

`preview.png` shows both at 16–128 px on dark and light.

## What's in this folder

| Path | What it is |
|---|---|
| `svg/vex-trace.svg`, `svg/vex-key.svg` | The masters, using `currentColor`. Use these inside the site and the admin, where the colour comes from `--primary`. |
| `svg/*-ember.svg` | Fixed ember `#D35413`, for places with no CSS (emails, slides, third-party profiles). |
| `svg/*-on-light.svg`, `svg/*-on-dark.svg` | Fixed `#BD3E00` (for light backgrounds) and `#F07040` (for dark backgrounds): the theme's own ember in each mode. |
| `svg/*-adaptive.svg` | Switches between those two with `prefers-color-scheme`. |
| `favicon/favicon-master.svg` | The Key at 512 px in ember `#D35413` on transparent: the image to upload to RealFaviconGenerator. |
| `favicon/favicon-adaptive.svg` | The Key, adaptive: use it as the final `favicon.svg`. |
| `png/` | Transparent PNGs: Key and Trace in ember at 16–1024 px, and the on-light and on-dark versions at 512 and 1024. |
| `lockup/vexcms-lockup-on-light.svg`, `lockup/vexcms-lockup-on-dark.svg` | The Trace and "VexCMS" set in Archivo. The text is still live text: outline it before shipping (step 4). |

## Geometry (keep exact)

- **Trace:** `M1.25 4.25H4.5L7.25 12.25a0.85 0.85 0 0 0 1.5 0L11.5 4.25H14.75`, stroke 2.5, square caps, miter joins, 16-unit box.
- **Key:** a 14 × 14 tile at (1, 1) with this path cut out of it by a mask, stroke 2.5, so the trace runs through the tile's edges: `M-1 5.25H4.5L7.25 11.5a0.85 0.85 0 0 0 1.5 0L11.5 5.25H17`. The mask id is `vex-key-cut`. When the SVG is inlined more than once on a page, give each copy its own id.
- **Colour:** ember only. Never use gradients, outlines, shadows, or rotate or stretch the mark.
- **Clear space:** at least a quarter of the mark's height on every side.
- **Lockup:** the Trace, then "VexCMS" in Archivo 700, width 112, tracking −0.02em. The gap between them is about 0.45 of the mark's height, and the mark is about 1.15× the cap height.

## Steps for the coding agent

### 1. Generate the favicons with RealFaviconGenerator

1. Go to https://realfavicongenerator.net and upload `favicon/favicon-master.svg` as the master picture.
2. **Desktop and search results:**
   - Keep the transparent background.
   - If it offers an SVG favicon with a dark-mode variant, set the light version to `#BD3E00` and the dark version to `#F07040`. Otherwise, after downloading, replace its `favicon.svg` with `favicon/favicon-adaptive.svg`.
3. **iOS (apple-touch-icon):**
   - Solid background `#08090C`, with about a 16% margin around the Key.
   - No transparency: iOS fills it with black otherwise.
4. **Web app manifest:**
   - Name "VexCMS", short name "Vex".
   - `theme_color` `#08090C`, `background_color` `#08090C`, display `browser` (the site isn't an installable app).
   - Icons on `#08090C` with about a 12% margin.
5. Generate and download the package. Expect at least:
   - `favicon.ico` (16/32/48)
   - `favicon.svg`
   - `favicon-96x96.png`
   - `apple-touch-icon.png` (180)
   - `web-app-manifest-192x192.png` and `web-app-manifest-512x512.png`
   - `site.webmanifest`

   If the generator's file list differs, use what it gives and note the difference in your report.
6. **If you can't use a browser:** say so in your report. Then generate the same file list from `favicon/favicon-master.svg` with a script, using `sharp` for the PNGs and an ICO encoder for `favicon.ico`, with the same backgrounds and margins as above. Don't rely on remembered settings from other projects.

### 2. Install the favicons in `apps/www`

- Use the Next.js App Router file conventions:
  - `app/favicon.ico`
  - `app/icon.svg` (the adaptive SVG)
  - `app/icon.png` (the 96 px)
  - `app/apple-icon.png`
  - `app/manifest.ts` (or the generated `site.webmanifest` in `public/`, with `metadata.manifest` set)
- Remove the old favicon files and any `icons` entries in `layout.tsx` metadata that point at them.
- Keep `viewport.themeColor` at `#F2F3F5` (light) and `#08090C` (dark).
- Check in a browser tab, light and dark, at 100% and 200% zoom. Run Lighthouse's PWA/manifest checks for warnings.

### 3. Replace the mark across the product

1. **`BrandMark` component:** variants `"trace"` (default) and `"key"`, drawn from `svg/vex-trace.svg` and `svg/vex-key.svg` with `currentColor`. Remove the old V path everywhere it's hard-coded (search for `M2.5 3.25 7.25 12.75` and `M4 8 L16 24`).
2. **Site header and footer:** the Trace plus "VexCMS" in Archivo (live text is fine here, because the site loads the font).
3. **Admin sidebar** (`@vexcms/react`): the Trace, "VexCMS", and the ADMIN tag, as in `reference/admin.html` of the Control Room package. The admin also takes `app/icon.svg` as its tab icon.
4. **Brand page downloads** (`/brand`, seeded in `convex/seed.ts`): replace the files in `public/brand/` and update the labels. Keep the brand page lead as edited in round 6.

   | File | Contents |
   |---|---|
   | `vexcms-logo-light.svg/.png` | Lockup on light |
   | `vexcms-logo-dark.svg/.png` | Lockup on dark |
   | `vexcms-mark.svg/.png` | Trace, ember |
   | `vexcms-mark-240.png` | Trace, ember, 240 px |
   | `vexcms-key.svg/.png` | Key, ember (new) |

5. **Social and repo:** the OG image generator, the GitHub repo and org avatar (Key, `png/vex-key-on-dark-1024.png` on `#08090C`), the README header, and the docs site's logo and favicon.
6. **Scaffolded projects** (`create-vexcms`): don't give users' apps the VexCMS favicon. The admin route in a scaffolded app can show the Key in its sidebar only. Ask the owner if unsure.

### 4. Outline the lockup text

The lockups set "VexCMS" as live text in Archivo, and downloadable logos must not depend on a font:

1. Take the vendored Archivo variable font (see the Control Room package, `brand/fonts.ts`) and instance it at `wght 700`, `wdth 112` (`fonttools varLib.instancer`).
2. Convert "VexCMS" to paths (`opentype.js` or fonttools) and write `vexcms-logo-light.svg` and `vexcms-logo-dark.svg` with the Trace and the outlined text, matching `lockup/*.svg`.
3. Export PNGs at 1024 and 2048 px wide.

### 5. Report

- The final file list and where each file lives.
- Screenshots of the favicon in a light and a dark tab, the header, the admin sidebar, and the brand page downloads.
- Anything the generator did differently from these settings.
