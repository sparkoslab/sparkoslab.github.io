import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, mkdtempSync, writeFileSync, mkdirSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { App } from "../script.js";

const check = (text) => new App().analyze(text);
const kind = (name) => App.parseLine(`?? ${name}`).sensitive;
function project(run) {
  const d = mkdtempSync(join(tmpdir(), "leak-edge-"));
  const git = (...a) => execFileSync("git", ["-C", d, "-c", "user.name=t", "-c", "user.email=t@t", ...a], { encoding: "utf8", maxBuffer: 1e9 });
  git("init", "-q");
  const status = (...a) => git(...a, "status", "--porcelain=v1", "--untracked-files=all");
  try { run({ d, git, status, put: (f, t = "s\n") => writeFileSync(join(d, f), t) }); } finally { rmSync(d, { recursive: true }); }
}

test("names that often mean secrets", () => {
  for (const n of [".env", ".ENV", ".envrc", "prod.env", ".env.production", "a/.git-credentials", ".aws/credentials", "credentials", ".htpasswd", ".pgpass", ".npmrc",
    "terraform.tfstate", "terraform.tfstate.backup", "prod.tfvars", "id_rsa", "id_rsa_work", "id_ed25519_sk", "AuthKey.p8", "vpn.ovpn", ".ssh/config", "client_secret_1.json", "data.sqlite3"]) assert.ok(kind(n), n);
});

test("names that don't", () => {
  for (const n of [".env.example", "example.env", "id_rsa.pub", "keyboard.py", "src/token.py", "tokenizer.json", "tokenizer_config.json", "special_tokens_map.json", "environment.yml", "README.md"]) assert.equal(kind(n), null, n);
});

test("300 odd file names in real Git: each is read back exactly, and its .gitignore line hides it", () => {
  for (const quote of ["true", "false"]) project(({ status, put }) => {
    const chars = [..." !#$%&'()*+,-;=?@[]^_`{}~\"\\\t\n→éß日本😀🔑ab1"];
    let seed = 385;
    const next = (n) => (seed = (seed * 48271) % 2147483647) % n;
    const names = new Set();
    while (names.size < 300) names.add(`${names.size}${Array.from({ length: 1 + next(9) }, () => chars[next(chars.length)]).join("")}.key`.normalize("NFC"));
    names.add("!bang.key"); names.add("#hash.key"); names.add("a -> b.key");
    for (const n of names) put(n);
    put("keep.txt");
    const app = new App();
    assert.equal(app.analyze(status("-c", `core.quotepath=${quote}`, "-c", "core.precomposeunicode=true")).ok, true);
    const r = app.getState(1e6);
    assert.deepEqual(new Set(r.files.filter((f) => f.sensitive).map((f) => f.path)), names);
    put(".gitignore", `${r.gitignoreLines.join("\n")}\n`);
    assert.deepEqual(check(status()).files.map((f) => f.path).sort(), [".gitignore", "keep.txt"]);
  });
});

test("modified then deleted, and a file turned into a link, count as whole files", () => project(({ d, git, status, put }) => {
  put("a.py"); put("b.py"); git("add", "."); git("commit", "-qm", "x");
  put("a.py", "new\n"); git("add", "a.py"); rmSync(join(d, "a.py")); rmSync(join(d, "b.py")); symlinkSync("x", join(d, "b.py"));
  const r = check(status());
  assert.deepEqual(r.files.map((f) => [f.path, f.exposed]), [["a.py", "whole file"], ["b.py", "whole file"]]);
}));

test("a folder line says its files were not checked", () => project(({ d, git, put }) => {
  mkdirSync(join(d, "certs")); put("certs/server.key");
  const r = check(git("status", "--porcelain"));
  assert.equal(r.foldersNotListed, 1);
  assert.equal(r.files[0].exposed, "whole folder, names not listed");
}));

test("messy pastes", () => {
  const good = [" M a.py\n?? .env", "M a.py\n?? .env", "me@mac app % git status --porcelain=v1 --untracked-files=all\n M a.py\n?? .env",
    "warning: could not open directory 'x/': Permission denied\n M a.py\n?? .env", " M a.py\r\n?? .env\r\n\r\n", "## main...origin/main\n M a.py\n?? .env"];
  for (const t of good) { const r = check(t); assert.deepEqual([r.ok, r.checked, r.sensitiveNames], [true, 2, 1], t); }
  // A file whose name looks like the command is still a file.
  assert.equal(check('?? "git status -s.key"').sensitiveNames, 1);
});

test("a chat box turns line breaks into spaces: every file is still found", () => {
  for (const text of ["M app.py ?? prod.env ?? deploy/id_ed25519", " M app.py ?? prod.env ?? deploy/id_ed25519", "?? prod.env  M app.py ?? deploy/id_ed25519"]) {
    const r = check(text);
    assert.deepEqual([r.checked, r.sensitiveNames, r.gitignoreLines.length], [3, 2, 2], text);
  }
  const r = check('R  old.py -> "new name.py" ?? "my server.key"  D gone.py');
  assert.deepEqual(r.files.map((f) => f.path), ["my server.key", "new name.py", "gone.py"]);
  // Words after the list must not be swallowed into a file name.
  assert.equal(check("?? prod.env What is risky here?").ok, false);
});

test("the two copies of the agent network agree", async () => {
  const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
  const network = JSON.parse(read("leak_check.network.json"));
  for (const line of network.tools[0].instructions.trim().split("\n")) assert.ok(read("leak_check.hocon").includes(line), line);
});

test("refuses anything that isn't the command's output", () => {
  for (const t of ["", "  \n", null, undefined, "hello there", "On branch main\nnothing to commit, working tree clean", "1 .M N... 100644 100644 100644 a b a.py",
    "fatal: not a git repository", "diff --git a/x b/x\n+SECRET=1", "{}", "git status --porcelain=v1 --untracked-files=all"]) assert.equal(check(t).ok, false, String(t));
});

test("an ignored file is never listed", () => {
  const r = check("!! .env\n!! node_modules/");
  assert.deepEqual([r.checked, r.couldBePickedUp, r.files.length, r.gitignoreLines.length], [2, 0, 0, 0]);
});

test("a huge list is read in full, and nothing is left out without saying so", () => {
  const text = Array.from({ length: 200000 }, (_, i) => `?? node_modules/p${i}/index.js`).concat(Array.from({ length: 200 }, (_, i) => `?? k/${i}.key`)).join("\n");
  const app = new App(); const start = performance.now(); const r = app.analyze(text);
  assert.ok(performance.now() - start < 5000);
  assert.deepEqual([r.checked, r.sensitiveNames, r.files.length, r.filesNotShown, r.gitignoreLines.length, r.gitignoreLinesNotShown], [200200, 200, 50, 200150, 50, 150]);
  assert.equal(app.getState(200).gitignoreLines.length, 200);
});
