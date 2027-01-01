import { App } from "./script.js";
const $ = (id) => document.getElementById(id);
const el = (tag, text, cls) => { const n = document.createElement(tag); if (text) n.textContent = text; if (cls) n.className = cls; return n; };

function draw() {
  const s = App.page.getState(Math.max(200, App.page.files.filter((f) => f.sensitive).length));
  $("result").hidden = !s.checked;
  if (!s.checked) return;
  $("summary").textContent = s.couldBePickedUp === 0
    ? "Nothing on this list could be picked up."
    : `${s.couldBePickedUp} of ${s.checked} files could be picked up, ${s.wholeFiles} of them whole. ${s.sensitiveNames} ${s.sensitiveNames === 1 ? "has a name" : "have names"} that often mean secrets.`;
  $("rows").replaceChildren(...s.files.map((f) => {
    const row = el("tr", "", f.sensitive ? "hot" : "");
    row.append(el("td", f.path), el("td", f.exposed), el("td", f.sensitive ?? ""));
    return row;
  }));
  $("more").textContent = [
    s.filesNotShown ? `${s.filesNotShown} more not shown. None of them has a name that often means secrets.` : "",
    s.foldersNotListed ? `${s.foldersNotListed} ${s.foldersNotListed === 1 ? "line is a folder" : "lines are folders"}, so the files inside are not checked. Use the full command above. If a folder is its own Git project, run the command inside it too.` : "",
  ].filter(Boolean).join(" ");
  $("fix").hidden = !s.gitignoreLines.length;
  $("lines").textContent = s.gitignoreLines.join("\n");
  $("tracked").textContent = s.trackedSensitive.length ? `Already tracked by Git, so .gitignore won't hide them: ${s.trackedSensitive.join(", ")}` : "";
}
App.page.listeners.push(draw);
$("command").textContent = App.COMMAND;
$("limits").replaceChildren(...App.page.getState().limits.map((l) => el("li", l)));
function check() {
  const r = App.page.analyze($("paste").value);
  $("message").textContent = r.ok ? "" : r.reason;
}
$("check").addEventListener("click", check);
$("sample").addEventListener("click", () => { $("paste").value = App.SAMPLE; check(); });
$("clear").addEventListener("click", () => { $("paste").value = ""; $("message").textContent = ""; App.page.clear(); });
