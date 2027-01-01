// Leak Check: which file names in a Git project often hold secrets.
// Reads names only, never contents. Makes no network request. Works in a browser and in Node.

export const TRACKED = "git ls-files";
export const PENDING = "git status --porcelain=v1 --untracked-files=all";
export const SAMPLE = [".env.example", ".env.production", ".gitignore", "README.md", "certs/server.key", "config/service-account.json",
  "data/customers.sqlite", "package.json", "src/app.js", "tests/fixtures/id_rsa"].join("\n");

// The first match wins. "high": the name nearly always means a secret. "look": it often does, and often does not.
const RULES = [
  ["skip", "", /(^|\/)(\.env|[^/]*(secret|credential|token|service[-_]?account)[^/]*|[^/]+\.tfvars)([-_.][^/]*)?[-_.](example|sample|template|dist|schema)([-_.][^/]*)?$/i],
  ["skip", "", /\.(pub|enc|gpg|age)$/i],
  ["high", "environment file", /(^|\/)(\.envrc|\.env(\.(local|prod|production|staging|live|secret)(\.local)?|\.[^/.]+\.local)?|(prod|production|secrets?)\.env)$/i],
  ["look", "environment file", /(^|\/)(\.env\.[^/]+|(?!example\.|sample\.|template\.)[^/]+\.env)$/i],
  ["high", "SSH key", /(^|\/)id_(rsa|dsa|ecdsa|ed25519)([-_.][^/]*)?$/i],
  ["look", "signing key, often the harmless debug one", /(^|\/)debug\.(keystore|jks)$/i],
  ["high", "private key (or a Keynote file)", /\.key$/i],
  ["high", "private key", /(\.(p8|p12|pfx|jks|keystore|ppk)|(^|\/)[^/]*priv[^/]*\.pem)$/i],
  ["look", "key or certificate", /\.pem$/i],
  ["high", "VPN login", /\.ovpn$/i],
  ["high", "password vault", /\.(kdbx?|agilekeychain|opvault)$/i],
  ["high", "saved login", /(^|\/)(\.netrc|_netrc|\.pgpass|\.htpasswd|\.git-credentials|\.pypirc|\.dockercfg|\.docker\/config\.json|\.aws\/credentials|\.kube\/config|kubeconfig)$/i],
  ["look", "package settings that can hold a login", /(^|\/)(\.npmrc|\.yarnrc\.yml)$/i],
  ["look", "folder that often holds logins", /(^|\/)\.(ssh|aws|gnupg|kube)\//i],
  ["high", "Terraform state", /\.tfstate(\.backup)?$/i],
  ["look", "Terraform variables", /\.tfvars(\.json)?$/i],
  ["high", "credentials file", /(^|\/)((client[-_]?)?secrets?|credentials?|service[-_]?account)([-_.][^/]*)?\.(json|ya?ml|toml|txt|ini|cfg)$/i],
  ["look", "name mentions a secret", /(^|\/)(?!tokenizer|special_tokens|added_tokens)[^/]*(credential|secret|service[-_]?account|password|api[-_]?key|token)[^/]*\.(json|ya?ml|toml|txt|ini|cfg|csv)$/i],
  ["high", "command history", /(^|\/)\.(bash|zsh|sh|python|psql|mysql|sqlite|node_repl)_history$/i],
  ["look", "database", /\.(sqlite3?|db|mdb)$/i],
  ["look", "database copy", /(\.(dump|bak)|(^|\/)[^/]*(dump|backup|export|prod)[^/]*\.sql(\.gz)?)$/i],
  ["look", "browser recording, can hold logins", /\.har$/i],
];
const TEST_FOLDER = /(^|\/)(tests?|__tests__|spec|fixtures?|testdata|test[-_]data|examples?|mocks?)\//i;

export function judge(path) {
  const [level, kind] = RULES.find(([, , rule]) => rule.test(path)) ?? ["skip", ""];
  if (level === "skip") return null;
  if (level === "high" && TEST_FOLDER.test(path)) return { level: "look", kind: `${kind} in a test or example folder` };
  return { level, kind };
}

// Git quotes unusual names in C style; octal escapes are UTF-8 bytes.
export function unquote(name) {
  if (!/^".*"$/.test(name)) return name;
  const bytes = [], body = name.slice(1, -1), plain = { n: 10, t: 9, r: 13, a: 7, b: 8, f: 12, v: 11, '"': 34, "\\": 92 };
  for (let i = 0; i < body.length; i += 1) {
    if (body[i] !== "\\") {
      const char = String.fromCodePoint(body.codePointAt(i));
      bytes.push(...new TextEncoder().encode(char));
      i += char.length - 1;
    } else if (/^[0-3][0-7]{2}/.test(body.slice(i + 1, i + 4))) {
      bytes.push(parseInt(body.slice(i + 1, i + 4), 8));
      i += 3;
    } else {
      bytes.push(plain[body[i + 1]] ?? 92);
      i += 1;
    }
  }
  return new TextDecoder().decode(new Uint8Array(bytes));
}

const NAME = String.raw`"(?:[^"\\]|\\.)*"|[^ "][^ ]*`;
const ENTRY = new RegExp(`^(?!   )([ MTADRCU?!]{2}) (${NAME})(?: -> (${NAME}))?$`);
function statusLine(line) {
  const m = ENTRY.exec(line);
  return m && { path: unquote(m[3] ?? m[2]), state: m[1] === "??" ? "new" : m[1] === "!!" ? "ignored" : m[1] === "D " ? "deleted" : "tracked" };
}

// A .gitignore line that matches exactly this path.
export const ignoreLine = (path) => `/${path.replace(/([\\*?[\]])/g, "\\$1").replace(/ $/, "\\ ")}`;
// --literal-pathspecs: a name like "a*.key" must not take other files with it.
export const untrackLine = (path) => `git --literal-pathspecs rm --cached -- '${path.replaceAll("'", "'\\''")}'`;
const CONTROL = /[\u0000-\u001f\u007f-\u009f\u2028\u2029\u202a-\u202e\u2066-\u2069\ufffd]/;
export const printable = (path) => path.replace(new RegExp(CONTROL, "g"), "\u25a1");

export function analyze(text) {
  const no = (reason) => ({ ok: false, reason });
  let lines = String(text ?? "").replace(/^\ufeff/, "").split(/\r?\n/).filter((l) => l.trim());
  const git = lines.find((l) => /^(fatal|error): /.test(l));
  if (git) return no(/not a git repository/.test(git) ? "Git says that folder is not a Git project. Go to your project folder first, then run the command again." : "That is an error message from Git, not a list of files.");
  // A paste from a terminal often brings along the command itself and Git's own warnings.
  lines = lines.filter((l) => !/^(## |warning: )|(^|[$%#>] ?)git (ls-files|status)( |$)/.test(l));
  if (!lines.length) return no("Nothing to check. Paste what the command printed. If it printed nothing, Git has no files to list there.");
  if (lines.some((l) => /^\s*(export )?[A-Za-z_][A-Za-z0-9_]*\s*=\s*\S|-----BEGIN /.test(l))) return no("That looks like the inside of a file, not a list of file names. Press Clear, then paste only what the command printed.");
  if (lines.every((l) => / /.test(l.trim()) && !/[./]/.test(l) && !statusLine(l))) return no("That does not look like a list of files.");

  // Copying often drops the first line's leading space: " M a.py" arrives as "M a.py".
  const first = /^[MTD] [^ ]/.test(lines[0]) && (lines.length === 1 || lines.slice(1).every(statusLine)) ? [` ${lines[0]}`, ...lines.slice(1)] : lines;
  const all = first.every(statusLine);
  // Both lists in one paste: a line counts as "git status" output only if it can't easily be a file name.
  const clear = /^(\?\?|!!| [MTD]|[MTADRC] ) /, mixed = lines.some((l) => clear.test(l) && statusLine(l));
  const files = new Map();
  for (const line of all ? first : lines) {
    const entry = (all || (mixed && /^(\?\?|!!|[ MTADRCU]{2}) /.test(line))) && statusLine(line);
    const f = entry || { path: unquote(line.trim()).replace(/^\.\//, ""), state: "tracked" };
    if (!files.has(f.path) || f.state === "tracked") files.set(f.path, f);
  }
  const list = [...files.values()].filter((f) => f.state !== "ignored");
  const found = list.map((f) => ({ ...f, ...judge(f.path) })).filter((f) => f.level);
  const high = found.filter((f) => f.level === "high"), look = found.filter((f) => f.level === "look");
  const safe = high.filter((f) => !CONTROL.test(f.path));
  return {
    ok: true,
    checked: list.length,
    high,
    look,
    folders: list.filter((f) => f.path.endsWith("/")).length,
    ignore: safe.map((f) => ignoreLine(f.path)),
    untrack: safe.filter((f) => f.state === "tracked").map((f) => untrackLine(f.path)),
    oddNames: high.length - safe.length,
  };
}
