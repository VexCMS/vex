#!/usr/bin/env node
/**
 * Static half of the `bundle-review` skill. Builds one TypeScript program
 * over every `packages/*` source file and reports what decides what a
 * consumer installs and bundles, without building anything:
 *
 * - `unreachable-file`: a source file no package entry (`exports`, `bin`)
 *   reaches through relative imports; `testOnly` when only tests reach it.
 * - `unused-export`: an exported declaration in a reachable file that no
 *   public entry exposes and no non-test file references.
 * - `duplicate-shape`: two or more exported, non-generic object types with
 *   the same flattened members (`auth?`/`ctx?: never` discriminators ignored).
 * - `client-directive-missing` / `client-directive-extra`: in a per-module
 *   package (tsup `listModuleEntries` and at least one `"use client"`
 *   module), a module the client rule of `standards/tooling/tsup-and-exports.md`
 *   covers without the directive, or a server module or entry barrel with it.
 * - `root-client-reach`: a `"use client"` module the package root (`.`)
 *   reaches through value imports, i.e. a client reference every Server
 *   Component importing the root registers.
 * - `side-effect-dropped`: a bare `import "x"` of a module its package
 *   declares side-effect-free, so a bundler drops the import.
 * - `side-effect-undeclared`: a module with a top-level effect statement its
 *   package declares side-effect-free.
 * - `side-effects-unset`: a published package without a `sideEffects` field.
 * - `dep-undeclared` / `dep-unused` / `dep-test-only` / `dep-type-only`: a
 *   published package's `dependencies` against the bare imports of its source.
 *
 * Usage: `node scan.mjs [--root <repo>]` prints `{ packages, findings }` as
 * JSON; every finding carries a stable `id` the ledger keys on. Exit codes:
 * `0` ok, `1` bad arguments.
 */

import fs from "node:fs";
import path from "node:path";
import { builtinModules } from "node:module";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import ts from "typescript";

const TEST_FILE = /\.(test|spec|typecheck)\.tsx?$/;
const SERVER_DIR = /(^|\/)server\//;
const BUILTINS = new Set(builtinModules);
const COMPILER_OPTIONS = {
  jsx: ts.JsxEmit.ReactJSX,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  target: ts.ScriptTarget.ES2022,
  customConditions: ["source"],
  strict: true,
  skipLibCheck: true,
  noEmit: true,
};

const toPosix = (file) => file.split(path.sep).join("/");
const escapeRegex = (text) => text.replace(/[.+?^${}()|[\]\\]/g, "\\$&");
const packageNameOf = (specifier) =>
  specifier.startsWith("@") ? specifier.split("/").slice(0, 2).join("/") : specifier.split("/")[0];

/**
 * Lists every workspace package under `packages/` that has a `src/` directory.
 *
 * @param {{ root: string }} props
 * @returns {Array<{ dir: string, manifest: Record<string, any>, tsupConfig: string }>}
 *   one entry per package, sorted by directory name; `tsupConfig` is the
 *   text of `tsup.config.ts`, or `""` when there is none.
 */
export function listPackages(props) {
  const packagesDir = path.join(props.root, "packages");
  return fs
    .readdirSync(packagesDir)
    .sort()
    .map((name) => path.join(packagesDir, name))
    .filter((dir) => fs.existsSync(path.join(dir, "package.json")) && fs.existsSync(path.join(dir, "src")))
    .map((dir) => {
      const tsupPath = path.join(dir, "tsup.config.ts");
      return {
        dir,
        manifest: JSON.parse(fs.readFileSync(path.join(dir, "package.json"), "utf8")),
        tsupConfig: fs.existsSync(tsupPath) ? fs.readFileSync(tsupPath, "utf8") : "",
      };
    });
}

/**
 * Maps a `./dist/<path>.js` target back to the `src/<path>.ts(x)` it is built from.
 *
 * @param {{ dir: string, target: string }} props - `dir` is the package directory.
 * @returns {string | null} The absolute source path, or `null` when no source file exists.
 */
export function distToSource(props) {
  const match = /^(?:\.\/)?dist\/(.+)\.js$/.exec(props.target);
  if (!match) return null;
  for (const extension of [".ts", ".tsx"]) {
    const file = path.join(props.dir, "src", match[1] + extension);
    if (fs.existsSync(file)) return file;
  }
  return null;
}

/**
 * Resolves a package's entry files from its manifest.
 *
 * @param {{ dir: string, manifest: Record<string, any> }} props
 * @returns {{ public: Map<string, string[]>, bin: string[] }} `public` maps
 *   each `exports` subpath to its source files (the `source` condition, else
 *   every `.js` condition mapped back to `src/`); `bin` holds each `bin`
 *   target mapped the same way.
 */
export function packageEntries(props) {
  const { dir, manifest } = props;
  const toSource = (target) => (target.startsWith("./src/") ? path.join(dir, target) : distToSource({ dir, target }));
  const publicEntries = new Map();
  for (const [subpath, value] of Object.entries(manifest.exports ?? {})) {
    if (typeof value !== "object" || value === null) continue;
    const targets = value.source
      ? [value.source]
      : Object.values(value).filter((target) => typeof target === "string" && target.endsWith(".js"));
    const files = [...new Set(targets.map(toSource).filter(Boolean))];
    if (files.length > 0) publicEntries.set(subpath, files);
  }
  const binTargets = typeof manifest.bin === "string" ? [manifest.bin] : Object.values(manifest.bin ?? {});
  return { public: publicEntries, bin: binTargets.map(toSource).filter(Boolean) };
}

/**
 * Whether a package's `sideEffects` field marks a file as effectful, with
 * webpack's semantics: absent or `true` marks everything, `false` nothing,
 * and a pattern without `/` matches the basename. Patterns are tested against
 * both the `./src/` path and its built `./dist/` path.
 *
 * @param {{ sideEffects: boolean | string[] | undefined, dir: string, file: string }} props
 * @returns {boolean}
 */
export function declaresSideEffects(props) {
  const { sideEffects, dir, file } = props;
  if (sideEffects === undefined || sideEffects === true) return true;
  if (sideEffects === false) return false;
  const sourcePath = `./${toPosix(path.relative(dir, file))}`;
  const distPath = sourcePath.replace(/^\.\/src\//, "./dist/").replace(/\.tsx?$/, ".js");
  return sideEffects.some((pattern) => {
    const regex = new RegExp(
      `^${pattern.split("**").map((part) => part.split("*").map(escapeRegex).join("[^/]*")).join(".*")}$`,
    );
    const candidates = pattern.includes("/") ? [sourcePath, distPath] : [path.basename(sourcePath), path.basename(distPath)];
    return candidates.some((candidate) => regex.test(candidate));
  });
}

/**
 * The client rule of `standards/tooling/tsup-and-exports.md`: a `.tsx`
 * module outside `server/`, a `use*.ts` hook, or a module calling
 * `createContext` needs its own `"use client"` directive.
 *
 * @param {{ srcRelative: string, text: string }} props - `srcRelative` is the path under `src/`.
 * @returns {boolean}
 */
export function needsClientDirective(props) {
  const { srcRelative, text } = props;
  if (SERVER_DIR.test(srcRelative)) return false;
  return srcRelative.endsWith(".tsx") || /(^|\/)use[A-Z][^/]*\.ts$/.test(srcRelative) || /\bcreateContext\s*[<(]/.test(text);
}

function listSourceFiles(dir) {
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== "node_modules" && entry.name !== "dist") files.push(...listSourceFiles(full));
    } else if (/\.tsx?$/.test(entry.name) && !entry.name.endsWith(".d.ts")) {
      files.push(full);
    }
  }
  return files;
}

function hasClientDirective(sourceFile) {
  const first = sourceFile.statements[0];
  return Boolean(
    first && ts.isExpressionStatement(first) && ts.isStringLiteral(first.expression) && first.expression.text === "use client",
  );
}

function isTypeOnlyReference(statement) {
  if (ts.isExportDeclaration(statement)) return statement.isTypeOnly;
  const clause = statement.importClause;
  if (!clause) return false;
  if (clause.isTypeOnly) return true;
  const named = clause.namedBindings;
  return Boolean(
    !clause.name && named && ts.isNamedImports(named) && named.elements.length > 0 && named.elements.every((element) => element.isTypeOnly),
  );
}

function isTopLevelEffect(statement) {
  if (ts.isExpressionStatement(statement)) return !ts.isStringLiteral(statement.expression);
  return ts.isIfStatement(statement) || ts.isForStatement(statement) || ts.isForOfStatement(statement) || ts.isTryStatement(statement);
}

/**
 * A file's module references: relative ones resolved to files (`edges`) and
 * bare package ones (`externals`). `bare` marks an `import "x"` with no bindings.
 */
function moduleReferences(sourceFile) {
  const edges = [];
  const externals = [];
  const add = (specifier, typeOnly, bare) => {
    if (specifier.startsWith(".")) {
      const target = specifier.endsWith(".css")
        ? path.resolve(path.dirname(sourceFile.fileName), specifier)
        : ts.resolveModuleName(specifier, sourceFile.fileName, COMPILER_OPTIONS, ts.sys).resolvedModule?.resolvedFileName;
      if (target) edges.push({ target: path.resolve(target), typeOnly, bare });
    } else if (!specifier.startsWith("node:") && !BUILTINS.has(specifier)) {
      externals.push({ name: packageNameOf(specifier), typeOnly, bare });
    }
  };
  for (const statement of sourceFile.statements) {
    const isReference = ts.isImportDeclaration(statement) || ts.isExportDeclaration(statement);
    if (isReference && statement.moduleSpecifier && ts.isStringLiteral(statement.moduleSpecifier)) {
      add(statement.moduleSpecifier.text, isTypeOnlyReference(statement), ts.isImportDeclaration(statement) && !statement.importClause);
    }
  }
  const visit = (node) => {
    if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword && node.arguments[0] && ts.isStringLiteral(node.arguments[0])) {
      add(node.arguments[0].text, false, false);
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  return { edges, externals };
}

function reach(props) {
  const { roots, references, valueOnly = false } = props;
  const seen = new Set();
  const queue = [...roots];
  while (queue.length > 0) {
    const file = queue.pop();
    if (seen.has(file)) continue;
    seen.add(file);
    for (const edge of references.get(file)?.edges ?? []) {
      if (!(valueOnly && edge.typeOnly)) queue.push(edge.target);
    }
  }
  return seen;
}

/**
 * Runs every static analysis over the workspace.
 *
 * @param {{ root: string }} props - The repository root.
 * @returns {{ packages: object[], findings: object[] }} findings sorted by `id`.
 */
export function scanWorkspace(props) {
  const root = fs.realpathSync(props.root);
  const packages = listPackages({ root }).map((pkg) => ({
    ...pkg,
    entries: packageEntries(pkg),
    files: listSourceFiles(path.join(pkg.dir, "src")),
  }));
  const allFiles = packages.flatMap((pkg) => pkg.files);
  const program = ts.createProgram(allFiles, COMPILER_OPTIONS);
  const checker = program.getTypeChecker();
  const rel = (file) => toPosix(path.relative(root, file));
  const ownerOf = (file) => packages.find((pkg) => file.startsWith(pkg.dir + path.sep));
  const isTest = (file) => TEST_FILE.test(file);
  const references = new Map(allFiles.map((file) => [file, moduleReferences(program.getSourceFile(file))]));
  const findings = new Map();
  const report = (finding) => findings.set(finding.id, finding);

  // ── Reachability ──────────────────────────────────────────────────────────
  const publicRoots = packages.flatMap((pkg) => [...pkg.entries.public.values()].flat());
  const prodReach = reach({ roots: [...publicRoots, ...packages.flatMap((pkg) => pkg.entries.bin)], references });
  const testReach = reach({ roots: allFiles.filter(isTest), references });
  const prodFiles = allFiles.filter((file) => prodReach.has(file) && !isTest(file));
  for (const file of allFiles) {
    if (isTest(file) || prodReach.has(file)) continue;
    report({
      kind: "unreachable-file",
      id: `unreachable-file:${rel(file)}`,
      package: ownerOf(file).manifest.name,
      file: rel(file),
      testOnly: testReach.has(file),
    });
  }

  // ── Unused exports ────────────────────────────────────────────────────────
  const normalize = (symbol) =>
    checker.getExportSymbolOfSymbol(symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol);
  const publicSymbols = new Set();
  for (const file of publicRoots) {
    const moduleSymbol = checker.getSymbolAtLocation(program.getSourceFile(file));
    for (const symbol of moduleSymbol ? checker.getExportsOfModule(moduleSymbol) : []) publicSymbols.add(normalize(symbol));
  }
  const collectReferences = (files) => {
    const used = new Set();
    for (const file of files) {
      const visit = (node) => {
        if (ts.isIdentifier(node) && !ts.isExportSpecifier(node.parent)) {
          const symbol = checker.getSymbolAtLocation(node);
          const isOwnName = symbol?.declarations?.some((declaration) => ts.getNameOfDeclaration(declaration) === node);
          if (symbol && !isOwnName) used.add(normalize(symbol));
        }
        ts.forEachChild(node, visit);
      };
      visit(program.getSourceFile(file));
    }
    return used;
  };
  const used = collectReferences(prodFiles);
  const usedByTests = collectReferences(allFiles.filter(isTest));
  for (const file of prodFiles) {
    const sourceFile = program.getSourceFile(file);
    const moduleSymbol = checker.getSymbolAtLocation(sourceFile);
    for (const exported of moduleSymbol ? checker.getExportsOfModule(moduleSymbol) : []) {
      const symbol = normalize(exported);
      if (symbol.declarations?.[0]?.getSourceFile() !== sourceFile || publicSymbols.has(symbol) || used.has(symbol)) continue;
      report({
        kind: "unused-export",
        id: `unused-export:${rel(file)}#${exported.getName()}`,
        package: ownerOf(file).manifest.name,
        file: rel(file),
        symbol: exported.getName(),
        testOnly: usedByTests.has(symbol),
      });
    }
  }

  // ── Duplicate shapes ──────────────────────────────────────────────────────
  const shapes = new Map();
  for (const file of prodFiles) {
    const sourceFile = program.getSourceFile(file);
    for (const node of sourceFile.statements) {
      const isShape = ts.isInterfaceDeclaration(node) || (ts.isTypeAliasDeclaration(node) && ts.isTypeLiteralNode(node.type));
      if (!isShape || node.typeParameters?.length || !(ts.getCombinedModifierFlags(node) & ts.ModifierFlags.Export)) continue;
      const members = checker
        .getPropertiesOfType(checker.getTypeAtLocation(node.name))
        .map((property) => {
          const optional = property.flags & ts.SymbolFlags.Optional ? "?" : "";
          const type = checker.typeToString(checker.getTypeOfSymbolAtLocation(property, node), undefined, ts.TypeFormatFlags.NoTruncation);
          return `${property.getName()}${optional}:${type}`;
        })
        .filter((member) => !/^(auth|ctx)\?:(never|undefined)$/.test(member))
        .sort();
      if (members.length < 2) continue;
      const key = members.join("; ");
      const symbol = checker.getSymbolAtLocation(node.name);
      shapes.set(key, [
        ...(shapes.get(key) ?? []),
        {
          name: node.name.text,
          at: `${rel(file)}:${sourceFile.getLineAndCharacterOfPosition(node.getStart()).line + 1}`,
          public: symbol ? publicSymbols.has(normalize(symbol)) : false,
        },
      ]);
    }
  }
  for (const [shape, members] of shapes) {
    const names = [...new Set(members.map((member) => member.name))].sort();
    if (names.length < 2) continue;
    report({ kind: "duplicate-shape", id: `duplicate-shape:${names.join("+")}`, shape, members });
  }

  // ── Client boundary ───────────────────────────────────────────────────────
  for (const pkg of packages) {
    const sourceFiles = pkg.files.filter((file) => !isTest(file)).map((file) => program.getSourceFile(file));
    if (!pkg.tsupConfig.includes("listModuleEntries") || !sourceFiles.some(hasClientDirective)) continue;
    const entryFiles = new Set([...pkg.entries.public.values()].flat());
    for (const sourceFile of sourceFiles) {
      const file = path.resolve(sourceFile.fileName);
      if (!prodReach.has(file)) continue;
      const srcRelative = toPosix(path.relative(path.join(pkg.dir, "src"), file));
      const isBarrel =
        entryFiles.has(file) &&
        sourceFile.statements.every(
          (statement) =>
            ts.isExportDeclaration(statement) ||
            ts.isImportDeclaration(statement) ||
            (ts.isExpressionStatement(statement) && ts.isStringLiteral(statement.expression)),
        );
      const has = hasClientDirective(sourceFile);
      if (!has && !isBarrel && needsClientDirective({ srcRelative, text: sourceFile.text })) {
        report({ kind: "client-directive-missing", id: `client-directive-missing:${rel(file)}`, package: pkg.manifest.name, file: rel(file) });
      }
      if (has && (isBarrel || SERVER_DIR.test(srcRelative))) {
        report({ kind: "client-directive-extra", id: `client-directive-extra:${rel(file)}`, package: pkg.manifest.name, file: rel(file) });
      }
    }
    for (const rootFile of pkg.entries.public.get(".") ?? []) {
      for (const file of reach({ roots: [rootFile], references, valueOnly: true })) {
        const sourceFile = program.getSourceFile(file);
        if (isTest(file) || !sourceFile || !hasClientDirective(sourceFile)) continue;
        report({ kind: "root-client-reach", id: `root-client-reach:${rel(file)}`, package: pkg.manifest.name, file: rel(file) });
      }
    }
  }

  // ── Side effects ──────────────────────────────────────────────────────────
  for (const file of prodFiles) {
    for (const edge of references.get(file).edges) {
      const target = ownerOf(edge.target);
      if (!edge.bare || !target) continue;
      if (declaresSideEffects({ sideEffects: target.manifest.sideEffects, dir: target.dir, file: edge.target })) continue;
      report({
        kind: "side-effect-dropped",
        id: `side-effect-dropped:${rel(file)}->${rel(edge.target)}`,
        package: target.manifest.name,
        file: rel(file),
        target: rel(edge.target),
      });
    }
    const owner = ownerOf(file);
    if (declaresSideEffects({ sideEffects: owner.manifest.sideEffects, dir: owner.dir, file })) continue;
    const sourceFile = program.getSourceFile(file);
    const effect = sourceFile.statements.find(isTopLevelEffect);
    if (!effect) continue;
    report({
      kind: "side-effect-undeclared",
      id: `side-effect-undeclared:${rel(file)}`,
      package: owner.manifest.name,
      file: rel(file),
      line: sourceFile.getLineAndCharacterOfPosition(effect.getStart()).line + 1,
    });
  }
  for (const pkg of packages) {
    if (pkg.manifest.private || pkg.manifest.sideEffects !== undefined) continue;
    report({ kind: "side-effects-unset", id: `side-effects-unset:${pkg.manifest.name}`, package: pkg.manifest.name });
  }

  // ── Dependencies ──────────────────────────────────────────────────────────
  for (const pkg of packages) {
    if (pkg.manifest.private) continue;
    const name = pkg.manifest.name;
    const declared = new Set([...Object.keys(pkg.manifest.dependencies ?? {}), ...Object.keys(pkg.manifest.peerDependencies ?? {})]);
    const prodImports = new Map();
    const testImports = new Set();
    for (const file of pkg.files) {
      const inProd = prodReach.has(file) && !isTest(file);
      const inTests = isTest(file) || testReach.has(file);
      for (const external of references.get(file).externals) {
        if (inProd) prodImports.set(external.name, (prodImports.get(external.name) ?? false) || !external.typeOnly);
        else if (inTests) testImports.add(external.name);
      }
    }
    for (const [dependency, hasValueImport] of prodImports) {
      if (declared.has(dependency) || dependency === name) continue;
      report({ kind: "dep-undeclared", id: `dep-undeclared:${name}:${dependency}`, package: name, dependency, typeOnly: !hasValueImport });
    }
    for (const dependency of Object.keys(pkg.manifest.dependencies ?? {})) {
      const hasValueImport = prodImports.get(dependency);
      if (hasValueImport === undefined) {
        const kind = testImports.has(dependency) ? "dep-test-only" : "dep-unused";
        report({ kind, id: `${kind}:${name}:${dependency}`, package: name, dependency });
      } else if (!hasValueImport) {
        report({ kind: "dep-type-only", id: `dep-type-only:${name}:${dependency}`, package: name, dependency });
      }
    }
  }

  return {
    packages: packages.map((pkg) => ({
      name: pkg.manifest.name,
      private: Boolean(pkg.manifest.private),
      dir: rel(pkg.dir),
      entries: {
        public: Object.fromEntries([...pkg.entries.public].map(([subpath, files]) => [subpath, files.map(rel)])),
        bin: pkg.entries.bin.map(rel),
      },
    })),
    findings: [...findings.values()].sort((a, b) => a.id.localeCompare(b.id)),
  };
}

function main() {
  const { values } = parseArgs({ options: { root: { type: "string", default: process.cwd() } } });
  process.stdout.write(`${JSON.stringify(scanWorkspace({ root: path.resolve(values.root) }), null, 2)}\n`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) main();
