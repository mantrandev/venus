export type Scope = "global" | "sidebar" | "list" | "search" | "title" | "tags" | "editor" | "table" | "suggest" | "find" | "palette";

export interface Binding {
  command: string;
  scope: Scope;
  mac: string[];
  other: string[];
  skipInText?: boolean;
}

export interface KeyLike {
  code: string;
  key: string;
  metaKey: boolean;
  ctrlKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
}

const row = (command: string, scope: Scope, mac: string | string[], other: string | string[] = mac, skipInText?: boolean): Binding => ({
  command,
  scope,
  mac: ([] as string[]).concat(mac),
  other: ([] as string[]).concat(other),
  ...(skipInText && { skipInText }),
});

const statusKeys = ["status-none", "status-active", "status-hold", "status-completed", "status-dropped"].map((id, i) =>
  row(id, "global", `Cmd+Ctrl+${i + 1}`, `Shift+Alt+${i + 1}`),
);

export const bindings: Binding[] = [
  row("palette", "global", "Mod+K"),
  row("new-note", "global", "Mod+N"),
  row("choose-template", "global", "Mod+T"),
  row("save", "global", "Mod+S"),
  row("fullscreen", "global", "Cmd+Ctrl+F", "F11"),
  row("font-bigger", "global", ["Mod+=", "Mod++"]),
  row("font-smaller", "global", "Mod+-"),
  row("theme", "global", "Mod+Alt+T"),
  row("close-window", "global", "Mod+W"),

  row("toggle-preview", "global", "Mod+E"),
  row("toggle-split", "global", "Mod+P"),
  row("toggle-sidebar", "global", "Mod+/"),
  row("distraction-free", "global", "Mod+Shift+D"),

  row("back", "global", "Cmd+Left", "Alt+Left", true),
  row("forward", "global", "Cmd+Right", "Alt+Right", true),
  row("next-note", "global", "Cmd+Shift+]", "Ctrl+Tab"),
  row("prev-note", "global", "Cmd+Shift+[", "Ctrl+Shift+Tab"),
  row("next-sidebar-item", "global", "Mod+Shift+J"),
  row("prev-sidebar-item", "global", "Mod+Shift+K"),
  row("focus-list", "global", "Cmd+Ctrl+L", "Ctrl+Alt+L"),
  row("focus-editor", "global", "Mod+Enter"),
  row("search", "global", "Mod+Shift+F"),
  row("search-all", "global", "Mod+Shift+Alt+F"),
  row("note-menu", "global", "Cmd+J", "Ctrl+J"),
  row("print", "global", "Mod+Alt+P"),
  row("focus-sidebar", "list", "Shift+Tab"),

  row("sidebar-down", "sidebar", "Down"),
  row("sidebar-up", "sidebar", "Up"),
  row("sidebar-expand", "sidebar", "Right"),
  row("sidebar-collapse", "sidebar", "Left"),
  row("sidebar-open", "sidebar", ["Enter", "Tab"]),
  row("rename-notebook", "sidebar", "F2"),
  row("new-notebook", "sidebar", "Mod+Shift+N"),
  row("delete-notebook", "sidebar", "Mod+Backspace"),

  row("next-note", "list", "Down"),
  row("prev-note", "list", "Up"),
  row("select-next", "list", "Shift+Down"),
  row("select-prev", "list", "Shift+Up"),
  row("first-note", "list", "Home"),
  row("last-note", "list", "End"),
  row("focus-title", "list", ["Enter", "Tab"]),
  row("focus-editor", "list", "Mod+Enter"),
  row("pin", "list", "P"),
  row("move-to-notebook", "list", "M"),
  row("search", "list", "/"),
  row("duplicate-note", "list", "Mod+D"),
  row("trash-note", "list", "Mod+Backspace"),
  row("move-to-notebook", "global", "Cmd+Ctrl+M", "Ctrl+Alt+M"),
  row("pin", "global", "Mod+Shift+P"),
  row("restore-note", "list", "R"),
  row("delete-forever", "list", "Shift+Backspace"),
  row("leave-search", "search", ["Enter", "Down"]),
  row("clear-search", "search", "Escape"),

  ...statusKeys,

  row("title-to-tags", "title", "Enter"),
  row("title-to-body", "title", "Down"),
  row("body-to-title", "editor", "Up"),
  row("tag-add", "tags", ["Enter", ","]),
  row("tag-remove-last", "tags", "Backspace"),
  row("tag-leave", "tags", "Escape"),
  row("tag-next", "tags", "Down"),
  row("tag-prev", "tags", "Up"),
  row("tag-to-body", "tags", "Tab"),

  row("bold", "editor", "Mod+B"),
  row("italic", "editor", "Mod+I"),
  row("strikethrough", "editor", "Mod+U"),
  row("inline-code", "editor", "`"),
  row("heading-1", "editor", "Mod+1"),
  row("heading-2", "editor", "Mod+2"),
  row("heading-3", "editor", "Mod+3"),
  row("heading-4", "editor", "Mod+4"),
  row("bullet-list", "editor", "Mod+Shift+L"),
  row("numbered-list", "editor", "Mod+Shift+O"),
  row("task-list", "editor", "Mod+Shift+T"),
  row("blockquote", "editor", "Mod+'"),
  row("code-block", "editor", "Mod+Shift+C"),
  row("horizontal-rule", "editor", "Mod+Shift+H"),
  row("insert-link", "editor", "Mod+Alt+K"),
  row("paste-plain", "editor", "Mod+Shift+Alt+V"),

  row("newline-continue", "editor", "Enter"),
  row("newline-plain", "editor", "Shift+Enter"),
  row("blank-line-below", "editor", "Mod+Enter"),
  row("line-above", "editor", "Mod+Shift+Enter"),
  row("indent", "editor", ["Tab", "Mod+]"]),
  row("unindent", "editor", ["Shift+Tab", "Mod+["]),
  row("move-line-up", "editor", "Alt+Up"),
  row("move-line-down", "editor", "Alt+Down"),
  row("copy-line-up", "editor", "Shift+Alt+Up"),
  row("copy-line-down", "editor", "Shift+Alt+Down"),
  row("delete-line", "editor", "Mod+D"),
  row("select-line", "editor", "Mod+L"),
  row("join-lines", "editor", "Ctrl+J", "Ctrl+Shift+J"),
  row("go-to-line", "editor", "Ctrl+G"),
  row("center-line", "editor", "Ctrl+L", []),
  row("open-link", "editor", "Shift+Ctrl+O", "Ctrl+Alt+O"),
  row("sort-lines", "editor", "Ctrl+F5", "Ctrl+F9"),
  row("reverse-sort-lines", "editor", "Shift+Ctrl+F5", "Shift+Ctrl+F9"),
  row("sort-lines-insensitive", "editor", "F5", "F9"),
  row("reverse-sort-lines-insensitive", "editor", "Shift+F5", "Shift+F9"),
  row("add-cursor-above", "editor", "Ctrl+Shift+Up"),
  row("add-cursor-below", "editor", "Ctrl+Shift+Down"),
  row("subword-left", "editor", "Ctrl+Alt+Left"),
  row("subword-right", "editor", "Ctrl+Alt+Right"),
  row("select-subword-left", "editor", "Ctrl+Alt+Shift+Left"),
  row("select-subword-right", "editor", "Ctrl+Alt+Shift+Right"),
  row("doc-start", "editor", "Ctrl+Up", []),
  row("doc-end", "editor", "Ctrl+Down", []),
  row("scroll-line-up", "editor", "Ctrl+PageUp", "Ctrl+Up"),
  row("scroll-line-down", "editor", "Ctrl+PageDown", "Ctrl+Down"),
  row("word-left", "editor", "Alt+B", []),
  row("word-right", "editor", "Alt+F", []),
  row("select-word-left", "editor", "Shift+Alt+B", []),
  row("select-word-right", "editor", "Shift+Alt+F", []),
  row("delete-word-after", "editor", ["Alt+D", "Ctrl+Alt+Backspace"], []),
  row("select-page-up", "editor", "Shift+Ctrl+V", []),
  row("select-matches", "editor", "Alt+F3"),
  row("undo", "editor", "Mod+Z"),
  row("redo", "editor", ["Mod+Shift+Z", "Mod+Y"]),
  row("undo-selection", "editor", "Mod+Alt+U"),
  row("redo-selection", "editor", "Shift+Mod+U"),

  row("suggest-next", "suggest", "Down"),
  row("suggest-prev", "suggest", "Up"),
  row("suggest-accept", "suggest", ["Enter", "Tab"]),
  row("suggest-close", "suggest", "Escape"),

  row("table-next-cell", "table", "Tab"),
  row("table-previous-cell", "table", "Shift+Tab"),
  row("table-next-row", "table", "Enter"),
  row("table-insert-row", "table", "Alt+Enter"),
  row("table-leave", "table", "Mod+Enter"),
  row("table-cell-left", "table", "Mod+Left"),
  row("table-cell-right", "table", "Mod+Right"),
  row("table-cell-up", "table", "Mod+Up"),
  row("table-cell-down", "table", "Mod+Down"),
  row("table-align-left", "table", "Mod+Alt+Left"),
  row("table-align-right", "table", "Mod+Alt+Right"),
  row("table-align-center", "table", "Mod+Alt+Up"),
  row("table-align-none", "table", "Mod+Alt+Down"),
  row("table-row-up", "table", "Mod+Alt+Shift+Up"),
  row("table-row-down", "table", "Mod+Alt+Shift+Down"),
  row("table-column-left", "table", "Mod+Alt+Shift+Left"),
  row("table-column-right", "table", "Mod+Alt+Shift+Right"),
  row("table-delete-column", "table", "Mod+Alt+Backspace"),
  row("table-insert-column", "table", "Mod+Alt+Enter"),
  row("table-delete-row", "table", "Mod+Shift+Backspace"),

  row("find", "editor", "Mod+F"),
  row("replace", "editor", "Mod+Alt+F"),
  row("find-next", "editor", "Mod+G", "F3"),
  row("find-previous", "editor", "Mod+Shift+G", "Shift+F3"),
  row("find-word", "editor", "Mod+F3"),
  row("find-word-previous", "editor", "Shift+Mod+F3"),
  row("find-next", "find", "Mod+G", "F3"),
  row("find-previous", "find", ["Mod+Shift+G", "Shift+Enter"], ["Shift+F3", "Shift+Enter"]),
  row("replace-all", "find", "Mod+Enter"),
  row("toggle-regex", "find", "Cmd+Alt+R", "Alt+R"),
  row("toggle-case", "find", "Cmd+Alt+C", "Alt+C"),
  row("close-find", "find", "Escape"),

  row("palette-next", "palette", ["Down", "Ctrl+N"]),
  row("palette-prev", "palette", ["Up", "Ctrl+P"]),
  row("palette-run", "palette", "Enter"),
  row("palette-close", "palette", "Escape"),
  row("template-edit", "palette", "Mod+Enter"),
];

export const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

const punctuation: Record<string, string> = {
  "/": "Slash",
  "'": "Quote",
  "=": "Equal",
  "-": "Minus",
  "[": "BracketLeft",
  "]": "BracketRight",
  "`": "Backquote",
  ",": "Comma",
};

const named: Record<string, string> = { Left: "ArrowLeft", Right: "ArrowRight", Up: "ArrowUp", Down: "ArrowDown" };

interface Chord {
  meta: boolean;
  ctrl: boolean;
  alt: boolean;
  shift: boolean;
  key: string;
}

export function parse(spec: string, mac: boolean): Chord {
  const parts = spec.endsWith("++") ? [...spec.slice(0, -2).split("+"), "+"] : spec.split("+");
  let key = parts.pop()!;
  const has = (m: string) => parts.includes(m);
  const chord = {
    meta: has("Cmd") || (mac && has("Mod")),
    ctrl: has("Ctrl") || (!mac && has("Mod")),
    alt: has("Alt"),
    shift: has("Shift"),
    key,
  };
  if (key === "+") {
    chord.key = "=";
    chord.shift = true;
  }
  return chord;
}

function codeOf(key: string) {
  if (/^[A-Z]$/.test(key)) return `Key${key}`;
  if (/^\d$/.test(key)) return `Digit${key}`;
  return punctuation[key] ?? named[key] ?? key;
}

export function matches(e: KeyLike, spec: string, mac: boolean) {
  const c = parse(spec, mac);
  if (e.metaKey !== c.meta || e.ctrlKey !== c.ctrl || e.altKey !== c.alt || e.shiftKey !== c.shift) return false;
  return e.code === codeOf(c.key) || (c.key in punctuation && e.key === c.key);
}

export const keysOf = (b: Binding, mac: boolean) => (mac ? b.mac : b.other);

export function resolve(e: KeyLike, scope: Scope, mac: boolean, inText: boolean): Binding | undefined {
  const find = (s: Scope) =>
    bindings.find((b) => b.scope === s && !(inText && b.skipInText) && keysOf(b, mac).some((k) => matches(e, k, mac)));
  return (scope !== "global" && find(scope)) || find("global");
}

export const ownedBy = (e: KeyLike, scope: Scope, mac = isMac) =>
  bindings.find((b) => b.scope === scope && keysOf(b, mac).some((k) => matches(e, k, mac)))?.command;

export function canonical(spec: string, mac: boolean) {
  const c = parse(spec, mac);
  return [c.ctrl && "Ctrl", c.alt && "Alt", c.shift && "Shift", c.meta && "Cmd", c.key].filter(Boolean).join("+");
}

const symbols: Record<string, string> = {
  Ctrl: "⌃",
  Alt: "⌥",
  Shift: "⇧",
  Cmd: "⌘",
  Backspace: "⌫",
  Enter: "↵",
  Left: "←",
  Right: "→",
  Up: "↑",
  Down: "↓",
  Tab: "⇥",
  Escape: "esc",
};

export function formatKey(spec: string, mac = isMac) {
  const parts = canonical(spec, mac).split("+");
  return mac ? parts.map((p) => symbols[p] ?? p).join("") : parts.join("+");
}

export function keyFor(command: string, mac = isMac) {
  const bound = bindings.filter((b) => b.command === command && keysOf(b, mac).length);
  const spec = (bound.find((b) => b.scope === "global") ?? bound[0])?.[mac ? "mac" : "other"][0];
  return spec ? formatKey(spec, mac) : undefined;
}
