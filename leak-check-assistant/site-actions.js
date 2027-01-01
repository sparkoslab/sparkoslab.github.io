// The page's operations, as actions the agent can call. Each wraps the method the page's own buttons use.
import { App } from "./script.js";

export function checkListDefinition(execute) {
  return {
    name: "check_file_list",
    description: `Check pasted output of "${App.COMMAND}" and return which files a tool that uploads local changes could pick up, which have names that often mean secrets, and .gitignore lines. Call it when the visitor pastes such output. Returns ok false with a reason if the text is something else.`,
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["text"],
      properties: { text: { type: "string", minLength: 1, maxLength: 400000, description: "The pasted lines, unchanged." } },
    },
    execute,
  };
}

export function registerActions(actions) {
  actions.register({
    name: "get_leak_check",
    description: "Read the list now on the page: files that could be picked up, names that often mean secrets, .gitignore lines, and what this check can't tell. Call it before answering about the visitor's files, and again each turn.",
    effect: "read",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: () => App.page.getState(),
  });
  actions.register({ ...checkListDefinition((args) => App.page.analyze(args.text)), effect: "write" });
}
