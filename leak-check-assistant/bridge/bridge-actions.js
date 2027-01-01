// What other agent sites can call. It checks the text they send with a fresh checker and keeps nothing,
// so it can't see what a visitor pasted on this site's own page. Open to every site for that reason.
import { App } from "../script.js";
import { checkListDefinition } from "../site-actions.js";

export function registerActions(actions) {
  actions.register({
    ...checkListDefinition((args) => new App().analyze(args.text)),
    effect: "read",
    availability: "bridge",
    callerOrigins: ["*"],
  });
}
