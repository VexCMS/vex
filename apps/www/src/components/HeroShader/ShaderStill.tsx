import { cn } from "~/lib/utils"

/**
 * CSS-only still frame approximating the "Reactive field" shader concept: a
 * dot grid tilted toward a horizon and masked at both edges. Renders
 * instantly, is server-safe (no `"use client"`, no canvas, no three/R3F —
 * those must never load unless `background` is `shader`, per the shared
 * decisions), and needs no WebGL.
 *
 * Doubles as the poster the `HeroShader` island shows (`next/dynamic({ ssr: false })`)
 * before it mounts (and the only thing rendered under 768px,
 * `prefers-reduced-motion`, or without WebGL), and as the founding offer
 * card's permanently-static frame (`variant="offer"`).
 *
 * Every colour is a theme token (`--color-live`, `--color-mark`,
 * `--color-hairline-strong`), so a theme edit in the admin recolours this
 * frame along with the live shader — no literal colours.
 *
 * @param props.className - Extra classes on the wrapper (sizing, radius,
 *   visibility at a breakpoint).
 * @param props.variant - `hero` renders at full strength; `offer` is the
 *   founding card's faint frame — lower opacity, no horizon glow.
 */
export function ShaderStill(props: { className?: string; variant: "hero" | "offer" }) {
  const isOffer = props.variant === "offer"

  return (
    <div
      aria-hidden
      className={cn("relative isolate overflow-hidden", props.className)}
      data-slot="hero-shader-still"
    >
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: "radial-gradient(circle, var(--color-live) 1.1px, transparent 1.1px)",
          backgroundSize: "28px 28px",
          maskImage: "radial-gradient(ellipse 85% 70% at 50% 100%, black, transparent 72%)",
          WebkitMaskImage: "radial-gradient(ellipse 85% 70% at 50% 100%, black, transparent 72%)",
          opacity: isOffer ? 0.14 : 0.32,
          transform: "perspective(480px) rotateX(62deg) scale(1.6)",
          transformOrigin: "50% 100%",
        }}
      />
      {isOffer ? null : (
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: "linear-gradient(to top, var(--color-mark) 0%, transparent 55%)",
            maskImage: "linear-gradient(to top, black, transparent 60%)",
            WebkitMaskImage: "linear-gradient(to top, black, transparent 60%)",
            opacity: 0.14,
          }}
        />
      )}
      <div
        className="absolute inset-x-0 bottom-0 h-px"
        style={{ backgroundColor: "var(--color-hairline-strong)", opacity: isOffer ? 0.25 : 0.5 }}
      />
    </div>
  )
}
