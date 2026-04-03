import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const REGISTRY_PATH = path.join(ROOT, "tests", "test-registry.json");
const TEST_FILE_PATTERN = /\.(test|spec)\.(ts|tsx)$/;
const IGNORED_DIRS = new Set(["node_modules", ".git", ".next", "coverage", "dist", "public"]);
const TEST_CASE_ID_PATTERN =
  /\b(?:it|test)(?:\.(?:only|skip|concurrent))*\(\s*(['"`])\[(?<id>[a-z0-9-]+)\][^'"`]*\1/g;
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const FIX_MODE = process.argv.includes("--fix");

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    if (IGNORED_DIRS.has(entry.name)) continue;

    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await walk(fullPath)));
      continue;
    }

    if (TEST_FILE_PATTERN.test(entry.name)) {
      files.push(fullPath);
    }
  }

  return files;
}

function toRepoRelative(filePath) {
  return path.relative(ROOT, filePath).split(path.sep).join("/");
}

function extractCaseIds(source) {
  const ids = [];
  const matches = source.matchAll(TEST_CASE_ID_PATTERN);
  for (const match of matches) {
    const id = match.groups?.id;
    if (id) ids.push(id);
  }
  return ids;
}

function inferArea(filePath) {
  const parts = filePath.split("/");
  const featIdx = parts.indexOf("features");
  if (featIdx !== -1 && parts[featIdx + 1]) return parts[featIdx + 1];
  const libIdx = parts.indexOf("lib");
  if (libIdx !== -1) return parts[libIdx + 1]?.replace(/\.(test|spec)\.(ts|tsx)$/, "") || "lib";
  return "unknown";
}

function inferLayer(filePath) {
  if (filePath.includes("/features/")) return "feature-unit";
  if (filePath.includes("/lib/")) return "shared-unit";
  if (filePath.includes("/api/") || filePath.includes("/route")) return "global-backend";
  return "unit";
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function fail(messages) {
  for (const message of messages) {
    console.error(`test-registry: ${message}`);
  }
  process.exit(1);
}

async function main() {
  const [registrySource, testFiles] = await Promise.all([
    readFile(REGISTRY_PATH, "utf8"),
    walk(ROOT),
  ]);

  const registry = JSON.parse(registrySource);
  const cases = Array.isArray(registry.cases) ? registry.cases : [];
  const registryErrors = [];
  const registryById = new Map();

  for (const entry of cases) {
    if (!entry?.id) {
      registryErrors.push('Registry entries must include an "id".');
      continue;
    }

    if (registryById.has(entry.id)) {
      registryErrors.push(`Duplicate registry case id "${entry.id}".`);
      continue;
    }

    if (!ISO_DATE_PATTERN.test(entry.addedOn ?? "")) {
      registryErrors.push(`Registry case "${entry.id}" must include addedOn in YYYY-MM-DD format.`);
    }

    if (!entry.file || typeof entry.file !== "string") {
      registryErrors.push(`Registry case "${entry.id}" must include a file path.`);
    }

    registryById.set(entry.id, entry);
  }

  const discoveredIds = new Map();

  for (const filePath of testFiles) {
    const relativePath = toRepoRelative(filePath);
    const source = await readFile(filePath, "utf8");
    const caseIds = extractCaseIds(source);

    if (caseIds.length === 0) {
      registryErrors.push(
        `Test file "${relativePath}" does not declare any case ids. Prefix every test title with [case-id].`
      );
      continue;
    }

    for (const caseId of caseIds) {
      const previousFile = discoveredIds.get(caseId);
      if (previousFile) {
        registryErrors.push(
          `Case id "${caseId}" is duplicated in "${previousFile}" and "${relativePath}".`
        );
        continue;
      }

      discoveredIds.set(caseId, relativePath);

      const registryEntry = registryById.get(caseId);
      if (!registryEntry) {
        registryErrors.push(`Missing registry entry for case id "${caseId}" in "${relativePath}".`);
        continue;
      }

      if (registryEntry.file !== relativePath) {
        registryErrors.push(
          `Registry case "${caseId}" points to "${registryEntry.file}" but the test lives in "${relativePath}".`
        );
      }
    }
  }

  for (const [caseId, entry] of registryById.entries()) {
    const discoveredFile = discoveredIds.get(caseId);
    if (!discoveredFile) {
      registryErrors.push(
        `Registry case "${caseId}" is not referenced by any test title in "${entry.file}".`
      );
    }
  }

  if (registryErrors.length > 0) {
    if (!FIX_MODE) {
      fail(registryErrors);
    }

    // --fix mode: reconcile the registry with discovered test cases
    console.log(`test-registry: fixing ${registryErrors.length} issue(s)…`);

    // Remove stale entries (in registry but not in code)
    const fixedCases = cases.filter((entry) => {
      if (!entry?.id) return false;
      return discoveredIds.has(entry.id);
    });

    // Fix file paths for entries that moved
    for (const entry of fixedCases) {
      const actualFile = discoveredIds.get(entry.id);
      if (actualFile && entry.file !== actualFile) {
        entry.file = actualFile;
      }
    }

    // Add new entries (in code but not in registry)
    const existingIds = new Set(fixedCases.map((e) => e.id));
    const today = todayISO();

    for (const [caseId, filePath] of discoveredIds.entries()) {
      if (existingIds.has(caseId)) continue;

      fixedCases.push({
        id: caseId,
        addedOn: today,
        file: filePath,
        layer: inferLayer(filePath),
        area: inferArea(filePath),
        description: "",
      });
    }

    // Sort by file then id for stable output
    fixedCases.sort((a, b) => a.file.localeCompare(b.file) || a.id.localeCompare(b.id));

    const updatedRegistry = {
      version: registry.version ?? 1,
      lastUpdatedOn: today,
      cases: fixedCases,
    };

    await writeFile(REGISTRY_PATH, JSON.stringify(updatedRegistry, null, 2) + "\n", "utf8");

    const added = fixedCases.length - cases.filter((e) => discoveredIds.has(e?.id)).length;
    const removed = cases.length - cases.filter((e) => discoveredIds.has(e?.id)).length;
    console.log(
      `test-registry: fixed — added ${added}, removed ${removed}, total ${fixedCases.length} cases`
    );
    return;
  }

  console.log(
    `test-registry: validated ${discoveredIds.size} cases across ${testFiles.length} test files`
  );
}

main().catch((error) => {
  fail([error instanceof Error ? error.message : String(error)]);
});
