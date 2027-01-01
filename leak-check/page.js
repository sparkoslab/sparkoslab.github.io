import { analyze, printable, SAMPLE } from "./leakcheck.js";

const $ = (id) => document.getElementById(id);
const make = (tag, text, cls) => Object.assign(document.createElement(tag), { textContent: text, className: cls ?? "" });
const STATE = { new: " \u00b7 not in Git yet", deleted: " \u00b7 deleted, but old commits hold it" };
const MOST = 500; // rows drawn per list; the counts and the fix lines always cover everything

async function copy(button, text) {
  const label = button.dataset.label ??= button.textContent;
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = "Copied";
  } catch {
    button.textContent = "Select it and copy";
  }
  setTimeout(() => { button.textContent = label; }, 1600);
}

function draw(list, files) {
  $(`${list}-box`).hidden = !files.length;
  const rows = files.slice(0, MOST).map((f) => {
    const row = make("li", "");
    row.append(make("code", printable(f.path)), make("span", f.kind + (STATE[f.state] ?? ""), "kind"));
    return row;
  });
  if (files.length > MOST) rows.push(make("li", `and ${(files.length - MOST).toLocaleString("en-US")} more`));
  $(list).replaceChildren(...rows);
}

function check() {
  const r = analyze($("list").value);
  $("error").textContent = r.ok ? "" : r.reason;
  $("result").hidden = !r.ok;
  if (!r.ok) return;
  const many = (n, one, more) => `${n.toLocaleString("en-US")} ${n === 1 ? one : more}`;
  const n = r.high.length;
  $("verdict").textContent = n ? `${many(n, "name nearly always means", "names nearly always mean")} a secret` : r.look.length ? "No obvious secrets, but some names to look at" : "No risky names found";
  $("result").dataset.level = n ? "high" : r.look.length ? "look" : "none";
  $("counts").textContent = `${many(r.checked, "file name", "file names")} checked. ${r.look.length ? `${many(r.look.length, "is", "are")} worth a look.` : ""} ${r.folders ? `${many(r.folders, "folder", "folders")} came as one line, so the names inside were not checked.` : ""}`;
  draw("high", r.high);
  draw("look", r.look);
  $("untrack-box").hidden = !r.untrack.length;
  $("untrack").textContent = r.untrack.join("\n");
  $("ignore-box").hidden = !r.ignore.length;
  $("ignore").textContent = r.ignore.join("\n");
  $("odd").textContent = r.oddNames ? `${many(r.oddNames, "name holds", "names hold")} invisible characters (shown as \u25a1). Fix by hand.` : "";
  $("history").hidden = !r.high.some((f) => f.state !== "new");
}

$("check").onclick = () => { check(); ($("result").hidden ? $("error") : $("result")).scrollIntoView({ block: "nearest" }); };
$("list").onpaste = () => setTimeout(check);
$("sample").onclick = () => { $("list").value = SAMPLE; check(); };
$("clear").onclick = () => { $("list").value = ""; $("error").textContent = ""; $("result").hidden = true; for (const id of ["high", "look", "untrack", "ignore"]) $(id).replaceChildren(); $("list").focus(); };
for (const b of document.querySelectorAll("[data-copy]")) b.onclick = () => copy(b, $(b.dataset.copy).textContent);
$("check").disabled = $("sample").disabled = $("clear").disabled = false;
