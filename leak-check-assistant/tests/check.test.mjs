import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, mkdirSync, renameSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { App } from "../script.js";

test("a real git project: changed, new, ignored, renamed, deleted and odd names", () => {
  const d = mkdtempSync(join(tmpdir(), "leak-"));
  const git = (...a) => execFileSync("git", ["-C", d, "-c", "user.name=t", "-c", "user.email=t@t", ...a], { encoding: "utf8" });
  git("init", "-q");
  for (const f of ["a.py", "gone.py", "old.py"]) writeFileSync(join(d, f), `${f}\n`.repeat(9));
  writeFileSync(join(d, "tracked.pem"), "x\n");
  writeFileSync(join(d, ".gitignore"), "/hidden.key\n");
  git("add", "."); git("commit", "-qm", "x");
  writeFileSync(join(d, "a.py"), "changed\n"); writeFileSync(join(d, "tracked.pem"), "y\n");
  rmSync(join(d, "gone.py")); git("mv", "old.py", "new name.py");
  mkdirSync(join(d, "certs"));
  for (const f of [".env.local", ".env.example", "hidden.key", "certs/server [1].key", "clé.key", "added.py", 'q"x.sql']) writeFileSync(join(d, f), "s\n");
  git("add", "added.py");
  const app = new App();
  const r = app.analyze(git("status", "--porcelain=v1", "--untracked-files=all"));
  assert.equal(r.ok, true);
  const by = Object.fromEntries(r.files.map((f) => [f.path, f]));
  assert.equal(by["hidden.key"], undefined);
  assert.equal(by["a.py"].exposed, "changed lines and nearby lines");
  assert.equal(by["gone.py"].exposed, "whole file");
  assert.equal(by["added.py"].exposed, "whole file");
  assert.ok(by["new name.py"]);
  assert.equal(by[".env.example"].sensitive, null);
  for (const f of [".env.local", "certs/server [1].key", "clé.key", 'q"x.sql', "tracked.pem"]) assert.ok(by[f]?.sensitive, f);
  assert.deepEqual(r.trackedSensitive, ["tracked.pem"]);
  // The lines it writes must work in Git itself, and must not hide anything else.
  writeFileSync(join(d, ".gitignore"), `/hidden.key\n${r.gitignoreLines.join("\n")}\n`);
  const after = new App().analyze(git("status", "--porcelain=v1", "--untracked-files=all"));
  assert.deepEqual(after.files.filter((f) => f.sensitive).map((f) => f.path), ["tracked.pem"]);
  assert.ok(after.files.some((f) => f.path === ".env.example"));
  rmSync(d, { recursive: true });
});

test("refuses other text and changes nothing", () => {
  const app = new App();
  app.analyze(App.SAMPLE);
  for (const t of ["", "hello there", "?? ok\nnot git output"]) assert.equal(app.analyze(t).ok, false);
  assert.equal(app.getState().checked, 5);
});

test("the example: 5 files, 2 sensitive, 2 ignore lines", () => {
  const r = new App().analyze(App.SAMPLE);
  assert.deepEqual([r.checked, r.wholeFiles, r.sensitiveNames, r.gitignoreLines], [5, 4, 2, ["/.env.local", "/certs/server.key"]]);
});
