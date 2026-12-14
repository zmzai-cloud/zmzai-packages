import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);

// Match both Next.js-style imports and CommonJS scripts executed through tsx.
for (const [mode, load] of [["require", require], ["import", id => import(id)]]) {
  test(`@zmzai/db exposes the same models via ${mode} and its subpaths`, async () => {
    const db = await load("@zmzai/db");
    for (const name of ["User", "Session", "Account"]) {
      const subpath = await load("@zmzai/db/models/" + name.toLowerCase());
      const model = db[name + "Model"];
      assert.equal(model.modelName, name);
      assert.equal(model, subpath[name + "Model"]);
    }
    const auth = await load("@zmzai/db/auth/token");
    assert.equal(db.hashToken, auth.hashToken);
  });
}
