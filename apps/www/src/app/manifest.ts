import type { MetadataRoute } from "next";

/**
 * Replaces the generated `public/site.webmanifest` + `metadata.manifest`
 * string: this route is server-rendered (Next emits the `<link
 * rel="manifest">` itself, no client injection) and lets the name/colours
 * diverge from RealFaviconGenerator's generic defaults (it ships
 * `theme_color`/`background_color` `#ffffff` and `display: "standalone"`;
 * the site isn't an installable app, so this overrides both per the brand
 * assets README). The two icon PNGs aren't an App Router icon convention
 * (`icon.png` is already the 96px favicon), so they stay in `public/` with a
 * manual cache-bust query — `icon.svg`/`icon.png`/`apple-icon.png` get one
 * from Next's own content-hash fingerprinting instead.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "VexCMS",
    short_name: "Vex",
    theme_color: "#08090C",
    background_color: "#08090C",
    display: "browser",
    icons: [
      {
        src: "/web-app-manifest-192x192.png?v=20261217",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/web-app-manifest-512x512.png?v=20261217",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
