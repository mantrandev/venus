import { describe, expect, it } from "vitest";
import { bindings, canonical, formatKey, keyFor, keysOf, resolve, type Binding, type KeyLike, type Scope } from "./keymap";

function press(code: string, mods = "", key = ""): KeyLike {
  const has = (m: string) => mods.split("+").includes(m);
  return { code, key, metaKey: has("Cmd"), ctrlKey: has("Ctrl"), altKey: has("Alt"), shiftKey: has("Shift") };
}

const on = (e: KeyLike, scope: Scope, mac: boolean, inText = false) => resolve(e, scope, mac, inText)?.command;

function conflicts(table: Binding[], mac: boolean) {
  const seen = new Map<string, string>();
  const found: string[] = [];
  for (const b of table) {
    for (const k of keysOf(b, mac)) {
      const id = `${b.scope} ${canonical(k, mac)}`;
      const other = seen.get(id);
      if (other && other !== b.command) found.push(`${id}: ${other} vs ${b.command}`);
      seen.set(id, b.command);
    }
  }
  return found;
}

describe("conflicts", () => {
  it("finds two commands on one key in one scope", () => {
    const table: Binding[] = [
      { command: "a", scope: "editor", mac: ["Mod+L"], other: ["Mod+L"] },
      { command: "b", scope: "editor", mac: ["Cmd+Alt+L"], other: ["Ctrl+L"] },
      { command: "c", scope: "list", mac: ["Mod+L"], other: ["Mod+L"] },
    ];
    expect(conflicts(table, true)).toEqual([]);
    expect(conflicts(table, false)).toEqual(["editor Ctrl+L: a vs b"]);
  });

  it("has none in the real keymap on macOS", () => {
    expect(conflicts(bindings, true)).toEqual([]);
  });

  it("has none in the real keymap on other platforms", () => {
    expect(conflicts(bindings, false)).toEqual([]);
  });
});

describe("resolve", () => {
  it("prefers the focused scope over global", () => {
    expect(on(press("KeyD", "Cmd"), "list", true)).toBe("duplicate-note");
    expect(on(press("KeyD", "Cmd"), "editor", true, true)).toBe("delete-line");
    expect(on(press("Enter", "Cmd"), "editor", true, true)).toBe("blank-line-below");
    expect(on(press("Enter", "Cmd"), "title", true, true)).toBe("focus-editor");
    expect(on(press("Enter", "Cmd"), "find", true, true)).toBe("replace-all");
    expect(on(press("Tab", "Shift"), "list", true)).toBe("focus-sidebar");
    expect(on(press("Tab", "Shift"), "editor", true, true)).toBe("unindent");
  });

  it("trashes a note with Mod+Backspace only from the list", () => {
    const e = press("Backspace", "Cmd");
    expect(on(e, "list", true)).toBe("trash-note");
    expect(on(e, "sidebar", true)).toBe("delete-notebook");
    expect(on(e, "editor", true, true)).toBeUndefined();
    expect(on(e, "title", true, true)).toBeUndefined();
    expect(on(e, "search", true, true)).toBeUndefined();
    expect(on(e, "global", true)).toBeUndefined();
    expect(on(press("Backspace", "Ctrl"), "list", false)).toBe("trash-note");
  });

  it("falls through to global when the scope has no binding", () => {
    expect(on(press("KeyN", "Cmd"), "editor", true, true)).toBe("new-note");
    expect(on(press("KeyK", "Cmd"), "title", true, true)).toBe("palette");
    expect(on(press("KeyE", "Cmd"), "list", true)).toBe("toggle-preview");
    expect(on(press("Slash", "Cmd", "/"), "editor", true, true)).toBe("toggle-sidebar");
    expect(on(press("KeyB", "Cmd"), "list", true)).toBeUndefined();
  });

  it("keeps line-edge keys native in text and editor", () => {
    const left = press("ArrowLeft", "Cmd");
    expect(on(left, "list", true)).toBe("back");
    expect(on(left, "global", true)).toBe("back");
    expect(on(left, "title", true, true)).toBeUndefined();
    expect(on(left, "editor", true, true)).toBeUndefined();
    expect(on(left, "search", true, true)).toBeUndefined();
    expect(on(press("ArrowRight", "Cmd"), "sidebar", true)).toBe("forward");
    expect(on(press("ArrowLeft", "Alt"), "list", false)).toBe("back");
    expect(on(press("ArrowLeft", "Alt"), "tags", false, true)).toBeUndefined();
  });

  it("uses the platform variant", () => {
    expect(on(press("Digit1", "Cmd+Ctrl"), "global", true)).toBe("status-none");
    expect(on(press("Digit5", "Cmd+Ctrl"), "global", true)).toBe("status-dropped");
    expect(on(press("Digit1", "Shift+Alt"), "global", false)).toBe("status-none");
    expect(on(press("Digit1", "Shift+Alt"), "global", true)).toBeUndefined();
    expect(on(press("Tab", "Ctrl"), "global", false)).toBe("next-note");
    expect(on(press("Tab", "Ctrl"), "global", true)).toBeUndefined();
    expect(on(press("BracketRight", "Cmd+Shift", "}"), "global", true)).toBe("next-note");
    expect(on(press("BracketLeft", "Cmd+Shift", "{"), "global", true)).toBe("prev-note");
    expect(on(press("KeyF", "Cmd+Ctrl"), "global", true)).toBe("fullscreen");
    expect(on(press("F11"), "global", false)).toBe("fullscreen");
    expect(on(press("KeyG", "Ctrl"), "editor", false, true)).toBe("go-to-line");
    expect(on(press("KeyG", "Cmd"), "editor", true, true)).toBe("find-next");
    expect(on(press("F3"), "editor", false, true)).toBe("find-next");
    expect(on(press("KeyL", "Ctrl"), "editor", true, true)).toBe("center-line");
    expect(on(press("KeyL", "Ctrl"), "editor", false, true)).toBe("select-line");
    expect(on(press("KeyR", "Cmd+Alt"), "find", true, true)).toBe("toggle-regex");
    expect(on(press("KeyR", "Alt"), "find", false, true)).toBe("toggle-regex");
  });

  it("matches punctuation by physical key or character", () => {
    expect(on(press("Quote", "Cmd", "'"), "editor", true, true)).toBe("blockquote");
    expect(on(press("Equal", "Cmd", "="), "global", true)).toBe("font-bigger");
    expect(on(press("Equal", "Cmd+Shift", "+"), "global", true)).toBe("font-bigger");
    expect(on(press("Minus", "Ctrl", "-"), "global", false)).toBe("font-smaller");
    expect(on(press("Backquote", "", "`"), "editor", true, true)).toBe("inline-code");
    expect(on(press("Slash", "", "/"), "list", true)).toBe("search");
    expect(on(press("Comma", "", ","), "tags", true, true)).toBe("tag-add");
    expect(on(press("IntlBackslash", "Cmd", "/"), "global", true)).toBe("toggle-sidebar");
    expect(on(press("BracketRight", "Cmd", "]"), "editor", true, true)).toBe("indent");
  });

  it("resolves table keys in the table scope and leaves the editor scope alone", () => {
    expect(on(press("Tab"), "table", true, true)).toBe("table-next-cell");
    expect(on(press("Tab"), "editor", true, true)).toBe("indent");
    expect(on(press("Enter"), "table", true, true)).toBe("table-next-row");
    expect(on(press("Enter"), "editor", true, true)).toBe("newline-continue");
    expect(on(press("Enter", "Cmd"), "table", true, true)).toBe("table-leave");
    expect(on(press("ArrowLeft", "Cmd"), "table", true, true)).toBe("table-cell-left");
    expect(on(press("ArrowLeft", "Cmd"), "editor", true, true)).toBeUndefined();
    expect(on(press("ArrowUp", "Cmd+Alt"), "table", true, true)).toBe("table-align-center");
    expect(on(press("ArrowUp", "Cmd+Alt+Shift"), "table", true, true)).toBe("table-row-up");
    expect(on(press("Backspace", "Cmd+Alt"), "table", true, true)).toBe("table-delete-column");
    expect(on(press("ArrowLeft", "Ctrl+Alt"), "table", false, true)).toBe("table-align-left");
    expect(on(press("ArrowLeft", "Ctrl+Alt"), "editor", false, true)).toBe("subword-left");
  });

  it("gives palette keys priority while the palette is open", () => {
    expect(on(press("KeyN", "Ctrl"), "palette", false, true)).toBe("palette-next");
    expect(on(press("KeyN", "Ctrl"), "global", false)).toBe("new-note");
    expect(on(press("KeyP", "Ctrl"), "palette", true, true)).toBe("palette-prev");
    expect(on(press("Escape"), "palette", true, true)).toBe("palette-close");
  });
});

describe("display", () => {
  it("formats keys per platform", () => {
    expect(formatKey("Mod+Shift+P", true)).toBe("⇧⌘P");
    expect(formatKey("Mod+Shift+P", false)).toBe("Ctrl+Shift+P");
    expect(formatKey("Cmd+Ctrl+1", true)).toBe("⌃⌘1");
    expect(keyFor("next-note", true)).toBe("⇧⌘]");
    expect(keyFor("next-note", false)).toBe("Ctrl+Tab");
    expect(keyFor("center-line", false)).toBeUndefined();
    expect(keyFor("sort-title-desc", true)).toBeUndefined();
  });
});
