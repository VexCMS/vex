#!/usr/bin/env node
/**
 * Measured half of the `bundle-review` skill: what the BUILT packages cost.
 * Run after `pnpm --filter "@vexcms/*" --filter create-vexcms build`.
 *
 * Metrics:
 * - `tarballs`: per published package, `npm pack --dry-run` size, unpacked
 *   size and file count.
 * - `importCost`: minified bytes of every `scripts/check-import-cost.mjs`
 *   fixture, built by that script's own `buildFixture`.
 * - `site` (only with `--site`): per-route initial client KB from
 *   `scripts/check-site-bundle.mjs --report` for `apps/test` and `apps/www`.
 * - `deps`: per published package, each runtime dependency's installed
 *   closure (bytes and package count). Peers are skipped because the
 *   consumer brings them, and `workspace:` dependencies because their own
 *   tarballs are measured.
 *
 * Findings: `tarball-test-file` (a shipped file built from test code),
 * `tarball-stray-file` (build logs, `.tsbuildinfo`, `.turbo/`),
 * `tarball-sourcemaps` (the package ships `.map` files) and
 * `dep-duplicate-version` (a package's dependency closure holds two versions
 * of one package).
 *
 * Usage: `node measure.mjs [--root <repo>] [--site]` prints
 * `{ metrics, findings }` as JSON. Exit codes: `0` ok, `1` a measurement
 * command failed.
 */

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

import { listPackages } from "./scan.mjs";

const TEST_PATH = /(^|\/)(__tests__|test)\/|\.(test|spec)\.|testFixture/;
const STRAY_PATH = /(^|\/)\.turbo\/|\.log$|\.tsbuildinfo$/;
const byId = (a, b) => a.id.localeCompare(b.id);

/**
 * Findings for one package's packed file list. Test and stray files are
 * grouped per built module: `x.js`, `x.js.map`, `x.d.ts` and `x.d.ts.map`
 * become one finding keyed by the stem `x`, with their bytes summed.
 *
 * @param {{ name: string, files: Array<{ path: string, size: number }> }} props
 * @returns {object[]} sorted by `id`.
 */
export function tarballFindings(props) {
  const { name, files } = props;
  const grouped = new Map();
  for (const file of files) {
    const kind = TEST_PATH.test(file.path) ? "tarball-test-file" : STRAY_PATH.test(file.path) ? "tarball-stray-file" : null;
    if (!kind) continue;
    const stem = file.path.replace(/(\.d)?\.(js|ts)(\.map)?$/, "");
    const id = `${kind}:${name}:${stem}`;
    const finding = grouped.get(id) ?? { kind, id, package: name, module: stem, files: 0, bytes: 0 };
    finding.files += 1;
    finding.bytes += file.size;
    grouped.set(id, finding);
  }
  const findings = [...grouped.values()];
  const mapBytes = files.filter((file) => file.path.endsWith(".map")).reduce((sum, file) => sum + file.size, 0);
  if (mapBytes > 0) findings.push({ kind: "tarball-sourcemaps", id: `tarball-sourcemaps:${name}`, package: name, bytes: mapBytes });
  return findings.sort(byId);
}

/**
 * Parses `check-site-bundle.mjs --report` output lines
 * (`apps/test / (/(frontend)/(site)): 1234.5KB`).
 *
 * @param {string} text
 * @returns {Record<string, number>} KB keyed by `"<app> <route>"`.
 */
export function parseSiteReport(text) {
  const routes = {};
  for (const match of text.matchAll(/^(\S+) (\S+) \(.*\): ([\d.]+)KB$/gm)) routes[`${match[1]} ${match[2]}`] = Number(match[3]);
  return routes;
}

/**
 * Package names that appear with more than one version.
 *
 * @param {{ entries: Array<{ name: string, version: string }> }} props
 * @returns {Array<{ name: string, versions: string[] }>} sorted by name.
 */
export function duplicateVersions(props) {
  const versions = new Map();
  for (const entry of props.entries) versions.set(entry.name, new Set([...(versions.get(entry.name) ?? []), entry.version]));
  return [...versions]
    .filter(([, set]) => set.size > 1)
    .map(([name, set]) => ({ name, versions: [...set].sort() }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

function findInstalled(props) {
  for (let dir = props.fromDir; ; dir = path.dirname(dir)) {
    const candidate = path.join(dir, "node_modules", props.name);
    if (fs.existsSync(path.join(candidate, "package.json"))) return fs.realpathSync(candidate);
    if (path.dirname(dir) === dir) return null;
  }
}

function directoryBytes(dir) {
  let total = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.isSymbolicLink()) continue;
    const full = path.join(dir, entry.name);
    total += entry.isDirectory() ? directoryBytes(full) : fs.statSync(full).size;
  }
  return total;
}

/**
 * Walks a dependency's installed `dependencies` closure the way Node resolves
 * it (nearest `node_modules` upward, symlinks followed, so pnpm's layout
 * works).
 *
 * @param {{ fromDir: string, name: string }} props - `fromDir` is the depending package's directory.
 * @returns {Array<{ name: string, version: string, bytes: number }>} one entry
 *   per installed package directory, the dependency itself first; empty when
 *   it is not installed.
 */
export function dependencyClosure(props) {
  const seen = new Map();
  const queue = [props];
  while (queue.length > 0) {
    const { fromDir, name } = queue.shift();
    const dir = findInstalled({ fromDir, name });
    if (!dir || seen.has(dir)) continue;
    const manifest = JSON.parse(fs.readFileSync(path.join(dir, "package.json"), "utf8"));
    seen.set(dir, { name: manifest.name, version: manifest.version, bytes: directoryBytes(dir) });
    for (const child of Object.keys(manifest.dependencies ?? {})) queue.push({ fromDir: dir, name: child });
  }
  return [...seen.values()];
}

function packTarball(dir) {
  const output = execFileSync("npm", ["pack", "--dry-run", "--json", "--ignore-scripts"], {
    cwd: dir,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
  return JSON.parse(output)[0];
}

/**
 * Measures every published package, the import-cost fixtures, and
 * optionally the site routes.
 *
 * @param {{ root: string, site: boolean }} props
 * @returns {Promise<{ metrics: object, findings: object[] }>}
 */
export async function measureWorkspace(props) {
  const { root, site } = props;
  const metrics = { tarballs: {}, importCost: {}, site: {}, deps: {} };
  const findings = [];
  for (const pkg of listPackages({ root })) {
    if (pkg.manifest.private) continue;
    const name = pkg.manifest.name;
    const pack = packTarball(pkg.dir);
    metrics.tarballs[name] = { size: pack.size, unpackedSize: pack.unpackedSize, files: pack.entryCount };
    findings.push(...tarballFindings({ name, files: pack.files }));
    metrics.deps[name] = {};
    const closureEntries = [];
    for (const [dependency, range] of Object.entries(pkg.manifest.dependencies ?? {})) {
      if (range.startsWith("workspace:")) continue;
      const closure = dependencyClosure({ fromDir: pkg.dir, name: dependency });
      closureEntries.push(...closure);
      metrics.deps[name][dependency] = { bytes: closure.reduce((sum, entry) => sum + entry.bytes, 0), packages: closure.length };
    }
    for (const duplicate of duplicateVersions({ entries: closureEntries })) {
      findings.push({
        kind: "dep-duplicate-version",
        id: `dep-duplicate-version:${name}:${duplicate.name}`,
        package: name,
        dependency: duplicate.name,
        versions: duplicate.versions,
      });
    }
  }
  const { IMPORT_COST_FIXTURES, buildFixture } = await import(pathToFileURL(path.join(root, "scripts/check-import-cost.mjs")).href);
  for (const fixture of IMPORT_COST_FIXTURES) metrics.importCost[fixture.name] = (await buildFixture({ fixture })).bytes;
  if (site) {
    for (const app of ["apps/test", "apps/www"]) {
      const output = execFileSync("node", ["scripts/check-site-bundle.mjs", "--app", app, "--report"], { cwd: root, encoding: "utf8" });
      Object.assign(metrics.site, parseSiteReport(output));
    }
  }
  return { metrics, findings: findings.sort(byId) };
}

async function main() {
  const { values } = parseArgs({
    options: { root: { type: "string", default: process.cwd() }, site: { type: "boolean", default: false } },
  });
  try {
    const result = await measureWorkspace({ root: path.resolve(values.root), site: values.site });
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  } catch (error) {
    console.error(`measure: ${error.message}`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) await main();
