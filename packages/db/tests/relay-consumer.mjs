import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Reuse the esbuild pinned by the DB test runner (tsx).
const { buildSync } = createRequire(createRequire(import.meta.url).resolve("tsx"))("esbuild");
const db = new URL("../", import.meta.url);
const fixture = new URL("./relay/", import.meta.url);
const cwd = mkdtempSync(join(tmpdir(), "relay-db-"));
const env = { ...process.env, NODE_ENV: "test", COREPACK_ENABLE_NETWORK: "0" };
const manifest = join(cwd, "package.json");
const lock = join(cwd, "pnpm-lock.yaml");

function check(stage, pack) {
  const version = pack?.version ?? "0.1.0";
  console.log(`[relay] ${stage}: @zmzai/db@${version}`);
  if (pack) {
    const pkg = JSON.parse(readFileSync(manifest, "utf8"));
    pkg.dependencies["@zmzai/db"] = "file:" + pack.filename;
    writeFileSync(manifest, JSON.stringify(pkg, null, 2) + "\n");
  } else {
    copyFileSync(new URL("package.json", fixture), manifest);
    copyFileSync(new URL("pnpm-lock.yaml", fixture), lock);
  }

  execFileSync("pnpm", [
    "install", "--offline", "--ignore-scripts", "--strict-peer-dependencies",
    pack ? "--no-frozen-lockfile" : "--frozen-lockfile",
  ], { cwd, env, stdio: "inherit" });
  if (pack) {
    assert(readFileSync(lock, "utf8").includes(pack.integrity), "lock missing local tarball integrity");
  } else {
    for (const file of ["package.json", "pnpm-lock.yaml"]) {
      assert(readFileSync(join(cwd, file)).equals(readFileSync(new URL(file, fixture))), file + " changed");
    }
  }
  for (const [name, expected] of [["@zmzai/db", version], ["mongoose", "8.24.1"]]) {
    const pkg = JSON.parse(readFileSync(join(cwd, "node_modules", name, "package.json"), "utf8"));
    assert.equal(pkg.version, expected, name);
  }

  execFileSync(process.execPath, [
    "node_modules/typescript/bin/tsc", "--noEmit", "--strict", "--skipLibCheck",
    "--target", "ES2022", "--module", "ESNext", "--moduleResolution", "bundler", "search.ts",
  ], { cwd, env, stdio: "inherit" });
  // Relay transpiles @zmzai/db. Its locked version uses named imports from CommonJS mongoose.
  buildSync({
    absWorkingDir: cwd,
    entryPoints: ["search.ts"],
    bundle: true,
    platform: "node",
    external: ["mongoose"],
    outfile: "search.cjs",
  });
  execFileSync(process.execPath, ["search.cjs"], { cwd, env, stdio: "inherit" });
}

try {
  copyFileSync(new URL("search.ts", fixture), join(cwd, "search.ts"));
  check("locked");
  const [pack] = JSON.parse(execFileSync("npm", [
    "pack", "--offline", "--ignore-scripts", "--json", "--pack-destination", cwd,
  ], { cwd: db, env }));
  assert.equal(pack.name, "@zmzai/db");
  check("packed", pack);

  // Rollback must work without the candidate or the previous installation.
  rmSync(join(cwd, "node_modules"), { recursive: true });
  rmSync(join(cwd, pack.filename));
  check("rollback");
  console.log("[relay] locked, packed and rollback checks passed");
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
