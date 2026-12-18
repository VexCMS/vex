import { readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { defineConfig, type Plugin } from "vitest/config"

function glslRaw(): Plugin {
  return {
    name: "glsl-raw",
    transform(_code, id) {
      if (!id.endsWith(".glsl")) return null
      const source = readFileSync(id, "utf-8")
      return { code: `export default ${JSON.stringify(source)}`, map: null }
    },
  }
}

export default defineConfig({
  plugins: [glslRaw()],
  test: {
    // Threads, not `forks`: fork workers outlive a crashed/interrupted run.
    // See packages/core/vitest.config.ts.
    pool: "threads",
    globals: true,
    passWithNoTests: true,
    server: {
      deps: {
        // convex-test ships ESM only; inline so vitest doesn't externalize it.
        inline: ["convex-test"],
      },
    },
    // Two projects, because the setup file can't load outside a DOM: it pulls
    // axe-core, which reads `document` at import time and throws under the
    // `edge-runtime` environment the Convex function tests run in.
    projects: [
      {
        extends: true,
        test: {
          name: "app",
          environment: "jsdom",
          include: ["src/**/*.test.ts", "src/**/*.test.tsx"],
          // testing/setup.ts installs ResizeObserver/scrollIntoView polyfills as an
          // import-time side effect — no "./testing/setup" subpath exists, so the
          // barrel itself is the setup file. Same precedent as apps/test.
          setupFiles: ["@vexcms/react/testing", "@vexcms/test-utils/setupConsoleGuard"],
        },
      },
      {
        extends: true,
        test: {
          name: "convex",
          environment: "edge-runtime",
          include: ["convex/**/*.test.ts"],
          setupFiles: ["@vexcms/test-utils/setupConsoleGuard"],
          // A file's first `t.mutation` evaluates every `convex/` module through
          // convex-test, including `vex.config.server`. Alone that takes ~1s; under
          // `pnpm test`'s parallel turbo run it passed 5000ms (2026-11-07), so the
          // first case of `readOnlyAccess.test.ts` timed out.
          testTimeout: 15000,
        },
      },
    ],
    coverage: {
      // Deliberately NOT `enabled: true`. Coverage belongs to the `coverage`
      // script (which passes `--coverage`) and to turbo's `coverage` task,
      // which declares `coverage/**` as its outputs. Enabling it here made the
      // plain `test` script compute coverage too, which cost time and — because
      // vitest wipes `coverage/.tmp` at startup — meant two concurrent runs in
      // one package deleted each other's in-flight temp files and BOTH died on
      // `readCoverageFiles` ENOENT with every test passing.
      // `text` + `json-summary`, never `"default"`: `coverage.reporter` takes
      // istanbul reporter names, and `"default"` is a *test* reporter — passing it
      // here makes istanbul-reports throw `Cannot find module 'default'` and the
      // whole run exits 1 before a single test executes.
      reporter: ["text", "json-summary"],
      // Reported for visibility only. No thresholds, deliberately: a coverage
      // percentage must never be the thing that fails a run. Declaring a
      // permission callback in `src/auth/access.ts` that this app's own tests
      // never invoke is not a defect, and gating on it turns an authoring
      // choice into a red build. Only a stale test, or a test catching a real
      // problem, should fail `pnpm test`.
      reportOnFailure: true,
    },
  },
  resolve: {
    alias: {
      "~": fileURLToPath(new URL("./src", import.meta.url)),
      "@convex": fileURLToPath(new URL("./convex", import.meta.url)),
    },
  },
})
