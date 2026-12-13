import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { matchesGlob } from "node:path";

// Check the publishable tarball contents, including wildcard subpath exports.
for (const dir of ["db", "contracts", "theme"]) {
  const cwd = new URL("../packages/" + dir + "/", import.meta.url);
  const pkg = JSON.parse(readFileSync(new URL("package.json", cwd), "utf8"));
  const [pack] = JSON.parse(execFileSync("npm", ["pack", "--dry-run", "--json", "--ignore-scripts"], { cwd }));
  assert.equal(pack.name, "@zmzai/" + dir);
  assert.equal(pack.version, pkg.version);
  assert.equal(pkg.repository.directory, "packages/" + dir);
  const paths = pack.files.map(file => file.path);
  for (const entry of ["LICENSE", "README.md", "package.json"]) {
    assert(paths.includes(entry), pack.name + " missing " + entry);
  }
  assert(pkg.exports["."], pack.name + " missing root export");
  for (const value of Object.values(pkg.exports)) {
    for (const target of typeof value === "string" ? [value] : Object.values(value)) {
      assert(paths.some(path => matchesGlob("./" + path, target)), pack.name + " missing " + target);
    }
  }
  console.log(pack.id, paths.length, "files");
}
