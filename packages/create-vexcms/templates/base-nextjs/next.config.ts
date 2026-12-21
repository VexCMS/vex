import type { NextConfig } from "next"

import { existsSync, readFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"

import { env } from "./src/env.mjs"
import { buildContentSecurityPolicy } from "./src/lib/csp"

function isWorkspaceRoot(dir: string): boolean {
  if (existsSync(join(dir, "pnpm-workspace.yaml"))) {return true}
  const manifestPath = join(dir, "package.json")
  if (!existsSync(manifestPath)) {return false}
  try {
    const manifest: unknown = JSON.parse(readFileSync(manifestPath, "utf-8"))
    return typeof manifest === "object" && manifest !== null && "workspaces" in manifest
  } catch {
    return false
  }
}

const LOCKFILES = ["pnpm-lock.yaml", "package-lock.json", "yarn.lock", "bun.lock", "bun.lockb", "deno.lock"]

function findWorkspaceRoot(from: string): string {
  let dir = resolve(from)
  for (;;) {
    if (isWorkspaceRoot(dir)) {return dir}
    if (LOCKFILES.some((file) => existsSync(join(dir, file)))) {return resolve(from)}
    const parent = dirname(dir)
    if (parent === dir) {return resolve(from)}
    dir = parent
  }
}

let convexHost = ""
try {
  convexHost = new URL(env.NEXT_PUBLIC_CONVEX_URL).hostname
} catch {
}

const convexImageRemotePatterns: NonNullable<NextConfig["images"]>["remotePatterns"] = convexHost
  ? [{ hostname: convexHost }]
  : []

const isProduction = process.env.NODE_ENV === "production"

const securityHeaders: { key: string; value: string }[] = isProduction
  ? [
      {
        key: "Content-Security-Policy",
        value: buildContentSecurityPolicy({ convexHost, frameAncestors: "'self'" }),
      },
      { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "geolocation=(), camera=(), microphone=()" },
    ]
  : []

const nextConfig: NextConfig = {
  devIndicators: {
    position: "bottom-right",
  },
  allowedDevOrigins: ["127.0.01", "localhost"],
  reactCompiler: true,
  htmlLimitedBots: /.*/,
  turbopack: {
    root: findWorkspaceRoot(import.meta.dirname),
  },
  images: {
    remotePatterns: convexImageRemotePatterns,
  },
  async headers() {
    return securityHeaders.length > 0 ? [{ source: "/:path*", headers: securityHeaders }] : []
  },
}

export default nextConfig
