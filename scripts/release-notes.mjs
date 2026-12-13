/**
 * Builds the single GitHub Release body for one publish of the fixed
 * `@vexcms/*` group, so a publish notifies watchers once instead of once per
 * package.
 *
 * Every package in the group is published at the same version, and one
 * changeset usually lands in several packages' `CHANGELOG.md`. The notes list
 * each changelog entry of that version once, drop the
 * "Updated dependencies" entries the fixed group adds, and name every
 * published package.
 *
 * Usage (from the Release workflow, after `changesets/action` published):
 *   PUBLISHED_PACKAGES='[{"name":"@vexcms/core","version":"0.1.0-alpha.47"}]' \
 *     node scripts/release-notes.mjs --out release-notes.md
 *
 * Writes the notes to `--out` and prints the release version on stdout: the
 * version shared by the most published packages.
 *
 * Exit codes: `0` notes written; `2` bad input.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/**
 * Returns the entries under one version heading of a changesets
 * `CHANGELOG.md`: each top-level `- ` bullet with its continuation lines,
 * without "Updated dependencies" bullets.
 *
 * @param {object} props
 * @param {string} props.changelog - The CHANGELOG.md text.
 * @param {string} props.version - The version heading to read (`## <version>`).
 * @returns {string[]} The entries, trimmed, in file order.
 */
export function readChangelogEntries(props) {
  const lines = props.changelog.split("\n");
  const start = lines.findIndex((line) => line.trim() === `## ${props.version}`);
  if (start === -1) return [];
  const entries = [];
  let current = null;
  for (const line of lines.slice(start + 1)) {
    if (line.startsWith("## ")) break;
    if (line.startsWith("- ")) {
      if (current) entries.push(current);
      current = [line];
    } else if (line.startsWith("#")) {
      if (current) entries.push(current);
      current = null;
    } else if (current) {
      current.push(line);
    }
  }
  if (current) entries.push(current);
  return entries
    .map((entry) => entry.join("\n").trimEnd())
    .filter((entry) => !entry.startsWith("- Updated dependencies"));
}

/**
 * Builds the release version and Markdown body for one publish.
 *
 * @param {object} props
 * @param {{ name: string, version: string }[]} props.published - `changesets/action`'s `publishedPackages` output.
 * @param {Record<string, string>} props.changelogs - CHANGELOG.md text per package name; missing ones contribute no entries.
 * @returns {{ version: string, notes: string }}
 */
export function buildReleaseNotes(props) {
  const counts = new Map();
  for (const { version } of props.published) counts.set(version, (counts.get(version) ?? 0) + 1);
  const version = [...counts].sort((a, b) => b[1] - a[1])[0][0];

  const entries = [];
  for (const { name, version: packageVersion } of props.published) {
    for (const entry of readChangelogEntries({ changelog: props.changelogs[name] ?? "", version: packageVersion })) {
      if (!entries.includes(entry)) entries.push(entry);
    }
  }

  const packages = props.published
    .map(({ name, version: packageVersion }) => `- \`${name}\`${packageVersion === version ? "" : ` (${packageVersion})`}`)
    .join("\n");
  const changes = entries.length > 0 ? entries.join("\n") : "No changes beyond dependency updates.";
  return { version, notes: `## Changes\n\n${changes}\n\n## Published packages\n\n${packages}\n` };
}

function main() {
  const outIndex = process.argv.indexOf("--out");
  const out = outIndex === -1 ? undefined : process.argv[outIndex + 1];
  let published;
  try {
    published = JSON.parse(process.env.PUBLISHED_PACKAGES ?? "");
  } catch {
    published = undefined;
  }
  if (!out || !Array.isArray(published) || published.length === 0) {
    console.error("Usage: PUBLISHED_PACKAGES='<json array>' node scripts/release-notes.mjs --out <file>");
    process.exit(2);
  }

  const changelogs = {};
  for (const dir of fs.readdirSync(path.join(ROOT, "packages"))) {
    const manifestPath = path.join(ROOT, "packages", dir, "package.json");
    const changelogPath = path.join(ROOT, "packages", dir, "CHANGELOG.md");
    if (!fs.existsSync(manifestPath) || !fs.existsSync(changelogPath)) continue;
    const { name } = JSON.parse(fs.readFileSync(manifestPath, "utf-8"));
    changelogs[name] = fs.readFileSync(changelogPath, "utf-8");
  }

  const { version, notes } = buildReleaseNotes({ published, changelogs });
  fs.writeFileSync(out, notes);
  process.stdout.write(`${version}\n`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main();
}
