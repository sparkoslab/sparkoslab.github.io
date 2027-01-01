// Leak Check: which files in a Git project a tool that uploads "local changes" could pick up.
// Everything runs in this page. The visitor pastes the output of one git command: file names, never contents.
export class App {
  static COMMAND = "git status --porcelain=v1 --untracked-files=all";
  static SAMPLE = " M src/pricing.py\n?? .env.local\n?? notes/untracked_plan.md\n?? certs/server.key\n?? src/new_feature.py";
  // Name patterns that often hold secrets. A match is a reason to look, not proof.
  static RULES = [
    { kind: "environment file", test: /(^|\/)(\.env(rc|\.(?!example$|sample$|template$)[^/]+)?|(?!example\.|sample\.|template\.)[^/]+\.env)$/i },
    { kind: "private key or certificate", test: /\.(pem|key|p8|p12|pfx|jks|keystore|ppk|ovpn)$/i },
    { kind: "SSH key", test: /(^|\/)id_(rsa|dsa|ecdsa|ed25519)([-_][^/.]*)?$/i },
    { kind: "cloud or package login", test: /(^|\/)(\.npmrc|\.pypirc|\.netrc|\.pgpass|\.htpasswd|\.git-credentials|\.dockercfg|credentials|\.docker\/config\.json|kubeconfig)$/i },
    { kind: "folder that often holds logins", test: /(^|\/)\.(ssh|aws|gnupg|kube)\//i },
    { kind: "Terraform state or variables", test: /\.(tfstate(\.backup)?|tfvars(\.json)?)$/i },
    { kind: "credentials file", test: /(^|\/)(?!tokenizer|special_tokens|added_tokens)[^/]*(credential|secret|service[-_]?account|token)[^/]*\.(json|ya?ml|toml|txt|ini|cfg)$/i },
    { kind: "database or dump", test: /\.(sqlite3?|db|sql|dump)$/i },
  ];
  static page = new App();

  constructor() {
    this.files = [];
    this.version = 0;
    this.listeners = [];
  }

  // Git quotes unusual names in C style; octal escapes are UTF-8 bytes.
  static unquote(name) {
    if (!/^".*"$/.test(name)) return name;
    const bytes = [];
    const body = name.slice(1, -1);
    const plain = { n: 10, t: 9, r: 13, a: 7, b: 8, f: 12, v: 11, '"': 34, "\\": 92 };
    for (let i = 0; i < body.length; i += 1) {
      if (body[i] !== "\\") {
        const char = String.fromCodePoint(body.codePointAt(i));
        bytes.push(...new TextEncoder().encode(char));
        i += char.length - 1;
      } else if (/^[0-3][0-7]{2}/.test(body.slice(i + 1))) {
        bytes.push(parseInt(body.slice(i + 1, i + 4), 8));
        i += 3;
      } else {
        bytes.push(plain[body[i + 1]] ?? body.charCodeAt(i + 1));
        i += 1;
      }
    }
    return new TextDecoder().decode(new Uint8Array(bytes));
  }

  // One entry: a two-letter code, then a name, and for a rename "old -> new". Git quotes every name that has a space,
  // so a bare space always ends a name. That matters: a chat box turns line breaks into spaces.
  static ENTRY = /^([ MTADRCU?!]{2}) ("(?:[^"\\]|\\.)*"|[^ "][^ ]*)(?: -> ("(?:[^"\\]|\\.)*"|[^ "][^ ]*))?(?: (?=[ MTADRCU?!]{2} )|$)/;

  // Split a line that holds several entries. A line that is anything else comes back unchanged, and is refused later.
  static split(line) {
    const entries = [];
    for (let rest = line; rest;) {
      const match = App.ENTRY.exec(rest);
      if (!match || match[1] === "  ") return [line];
      entries.push(match[0].length < rest.length ? match[0].slice(0, -1) : match[0]);
      rest = rest.slice(match[0].length);
    }
    return entries;
  }

  static parseLine(line) {
    const match = App.ENTRY.exec(line);
    if (!match || match[1] === "  " || match[0] !== line) return null;
    const code = match[1];
    const path = App.unquote(match[3] ?? match[2]);
    const ignored = code === "!!";
    const untracked = code === "??";
    const folder = path.endsWith("/");
    const deleted = !untracked && !ignored && (code[1] === "D" || code === "D ");
    const rule = App.RULES.find((r) => r.test.test(path));
    return {
      path,
      state: ignored ? "ignored" : untracked ? "untracked" : deleted ? "deleted" : "changed",
      exposed: ignored ? "no" : folder ? "whole folder, names not listed" : untracked || deleted || /[AT]/.test(code) ? "whole file" : "changed lines and nearby lines",
      sensitive: rule ? rule.kind : null,
    };
  }

  analyze(text) {
    // A paste from a terminal often brings along the command itself and Git's own warnings.
    const lines = String(text ?? "").split(/\r?\n/).filter((l) => l.trim() && (App.parseLine(l) || App.split(l).length > 1 || !/^(## |warning: |.*\bgit status( -|$))/.test(l)));
    // Copying often drops the first line's leading space: " M a.py" arrives as "M a.py".
    if (/^[MTD] [^ ]/.test(lines[0] ?? "")) lines[0] = ` ${lines[0]}`;
    if (!lines.length) return { ok: false, reason: `Nothing to read. Run "${App.COMMAND}" in the project folder and paste what it prints. If it prints nothing, there are no local changes to pick up.` };
    const parsed = lines.flatMap(App.split).map(App.parseLine);
    const bad = parsed.findIndex((p) => !p);
    if (bad >= 0) return { ok: false, reason: `Line ${bad + 1} does not look like output of "${App.COMMAND}". Nothing was changed.` };
    this.files = parsed;
    this.version += 1;
    this.listeners.forEach((f) => f());
    return this.getState();
  }

  clear() {
    this.files = [];
    this.version += 1;
    this.listeners.forEach((f) => f());
    return this.getState();
  }

  // A .gitignore line that matches exactly this path. A line break or unreadable byte in a name becomes *.
  static ignoreLine(path) {
    return `/${path.replace(/([\\*?[\]])/g, "\\$1").replace(/[\r\n\uFFFD]/g, "*").replace(/ $/, "\\ ")}`;
  }

  // The page shows every risky name. The assistant gets the first 50 of each list, with counts of the rest.
  getState(most = 50) {
    const reach = this.files.filter((f) => f.exposed !== "no");
    const sensitive = reach.filter((f) => f.sensitive);
    const toIgnore = sensitive.filter((f) => f.state === "untracked");
    const tracked = sensitive.filter((f) => f.state !== "untracked");
    const files = [...sensitive, ...reach.filter((f) => !f.sensitive)].slice(0, Math.max(most, 50));
    return {
      ok: true,
      version: this.version,
      command: App.COMMAND,
      checked: this.files.length,
      couldBePickedUp: reach.length,
      wholeFiles: reach.filter((f) => f.exposed.startsWith("whole")).length,
      sensitiveNames: sensitive.length,
      foldersNotListed: reach.filter((f) => f.path.endsWith("/")).length,
      files,
      filesNotShown: reach.length - files.length,
      gitignoreLines: toIgnore.slice(0, most).map((f) => App.ignoreLine(f.path)),
      gitignoreLinesNotShown: Math.max(0, toIgnore.length - most),
      trackedSensitive: tracked.slice(0, most).map((f) => f.path),
      trackedSensitiveNotShown: Math.max(0, tracked.length - most),
      limits: [
        "This reads file names only. It cannot tell what was really sent, or whether a file holds a real secret.",
        "It shows the project as it is now, not as it was last week.",
        ".gitignore does nothing for a file Git already tracks.",
        "If a real key was in a file that may have been sent, replace the key and revoke the old one. Deleting the file is not enough.",
      ],
    };
  }
}
