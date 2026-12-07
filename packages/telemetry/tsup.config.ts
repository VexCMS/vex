import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts", "src/config.ts", "src/runtime/index.ts"],
  format: ["esm"],
  tsconfig: "tsconfig.build.json",
  dts: false, // Declarations come from `tsc --emitDeclarationOnly` in the build script — tsup's rollup-dts pegs the CPU on this graph.
  sourcemap: true,
  clean: true,
  // One self-contained file per entry. With splitting, esbuild emits bare
  // `import "./chunk-*.js"` ordering imports, and every bundler consuming this
  // `sideEffects: false` package warns `ignored-bare-import` on them. Only pure
  // helpers are shared between entries (runtime state lives in `runtime` alone),
  // so the duplication is harmless.
  splitting: false,
  external: ["@vexcms/core"],
});
