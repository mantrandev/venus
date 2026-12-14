import { history } from "@codemirror/commands";
import { markdown, markdownLanguage } from "@codemirror/lang-markdown";
import { EditorSelection, EditorState, type StateCommand } from "@codemirror/state";
import { describe, expect, it } from "vitest";
import { editorCommands as c, pasteLink } from "./markdown-commands";

function make(input: string, readOnly = false) {
  const a = input.indexOf("«");
  const doc = input.replace(/[«»|]/g, "");
  const selection =
    a >= 0 ? EditorSelection.single(a, input.indexOf("»") - 1) : EditorSelection.single(Math.max(input.indexOf("|"), 0));
  return EditorState.create({ doc, selection, extensions: [markdown({ base: markdownLanguage }), history(), EditorState.readOnly.of(readOnly)] });
}

function show(state: EditorState) {
  const { from, to } = state.selection.main;
  const doc = state.doc.toString();
  return from === to ? doc.slice(0, from) + "|" + doc.slice(from) : doc.slice(0, from) + "«" + doc.slice(from, to) + "»" + doc.slice(to);
}

function apply(state: EditorState, ...cmds: StateCommand[]) {
  for (const cmd of cmds) {
    cmd({ state, dispatch: (tr) => (state = tr.state) });
  }
  return state;
}

const run = (input: string, ...cmds: StateCommand[]) => show(apply(make(input), ...cmds));

describe("inline formatting", () => {
  it("bold wraps and toggles off", () => {
    expect(run("a «x» b", c.bold)).toBe("a **«x»** b");
    expect(run("a «x» b", c.bold, c.bold)).toBe("a «x» b");
    expect(run("«**x**»", c.bold)).toBe("«x»");
    expect(run("a|b", c.bold)).toBe("a**|**b");
    expect(run("a|b", c.bold, c.bold)).toBe("a|b");
  });

  it("italic wraps, toggles off and combines with bold", () => {
    expect(run("«x»", c.italic)).toBe("*«x»*");
    expect(run("«x»", c.italic, c.italic)).toBe("«x»");
    expect(run("**«x»**", c.italic)).toBe("***«x»***");
    expect(run("***«x»***", c.bold)).toBe("*«x»*");
    expect(run("***«x»***", c.italic)).toBe("**«x»**");
  });

  it("strikethrough wraps and toggles off", () => {
    expect(run("«x»", c.strikethrough)).toBe("~~«x»~~");
    expect(run("«x»", c.strikethrough, c.strikethrough)).toBe("«x»");
  });

  it("inline code needs a selection and toggles off", () => {
    expect(c["inline-code"]({ state: make("a|"), dispatch: () => {} })).toBe(false);
    expect(run("«x»", c["inline-code"])).toBe("`«x»`");
    expect(run("«x»", c["inline-code"], c["inline-code"])).toBe("«x»");
    expect(run("«`x`»", c["inline-code"])).toBe("«x»");
  });

  it("puts the cursor between the marks when nothing is selected", () => {
    expect(run("a |", c.bold)).toBe("a **|**");
    expect(run("a |", c.italic)).toBe("a *|*");
    expect(run("a |", c.strikethrough)).toBe("a ~~|~~");
    for (const cmd of [c.bold, c.italic, c.strikethrough]) {
      expect(run("a |", cmd, cmd)).toBe("a |");
      expect(run("|", cmd, cmd)).toBe("|");
    }
  });

  it("removes the format the cursor is in and selects the text", () => {
    for (const input of ["a **hel|lo** b", "a **hello|** b", "a **|hello** b", "a **hello**| b"]) expect(run(input, c.bold)).toBe("a «hello» b");
    expect(run("a *hel|lo* b", c.italic)).toBe("a «hello» b");
    expect(run("a ~~hel|lo~~ b", c.strikethrough)).toBe("a «hello» b");
    expect(run("a **hel|lo** b", c.bold, c.bold)).toBe("a **«hello»** b");
  });

  it("removes the format around or inside a selection", () => {
    expect(run("a **b «c» d** e", c.bold)).toBe("a «b c d» e");
    expect(run("a «b **c** d» e", c.bold)).toBe("a b «c» d e");
    expect(run("`a «b»`", c["inline-code"])).toBe("«a b»");
    expect(run("**a**«b»", c.bold)).toBe("**a****«b»**");
  });

  it("nests one format in another", () => {
    expect(run("**a «b» c**", c.italic)).toBe("**a *«b»* c**");
    expect(run("**a *b|* c**", c.bold)).toBe("«a *b* c»");
  });

  it("does nothing on a read-only note", () => {
    expect(c.bold({ state: make("«x»", true), dispatch: () => {} })).toBe(false);
  });
});

describe("line formatting", () => {
  it("headings set, switch level and toggle off", () => {
    for (const n of [1, 2, 3, 4]) {
      const h = c[`heading-${n}`];
      const marks = "#".repeat(n);
      expect(run("ab|c", h)).toBe(`${marks} ab|c`);
      expect(run("ab|c", h, h)).toBe("ab|c");
    }
    expect(run("# ab|c", c["heading-2"])).toBe("## ab|c");
    expect(run("|", c["heading-1"])).toBe("# |");
  });

  it("bulleted list sets, replaces other markers and toggles off", () => {
    expect(run("a|", c["bullet-list"])).toBe("- a|");
    expect(run("a|", c["bullet-list"], c["bullet-list"])).toBe("a|");
    expect(run("1. a|", c["bullet-list"])).toBe("- a|");
    expect(run("  a|", c["bullet-list"])).toBe("  - a|");
    expect(run("«a\nb»", c["bullet-list"])).toBe("- «a\n- b»");
  });

  it("numbered list numbers lines and toggles off", () => {
    expect(run("«a\nb»", c["numbered-list"])).toBe("1. «a\n2. b»");
    expect(run("«a\nb»", c["numbered-list"], c["numbered-list"])).toBe("«a\nb»");
    expect(run("- a|", c["numbered-list"])).toBe("1. a|");
  });

  it("task list sets and toggles off", () => {
    expect(run("a|", c["task-list"])).toBe("- [ ] a|");
    expect(run("a|", c["task-list"], c["task-list"])).toBe("a|");
    expect(run("- a|", c["task-list"])).toBe("- [ ] a|");
    expect(run("- [x] a|", c["task-list"])).toBe("a|");
  });

  it("blockquote sets and toggles off", () => {
    expect(run("«a\nb»", c.blockquote)).toBe("> «a\n> b»");
    expect(run("«a\nb»", c.blockquote, c.blockquote)).toBe("«a\nb»");
  });

  it("code block wraps and toggles off", () => {
    expect(run("«a»", c["code-block"])).toBe("```\n«a»\n```");
    expect(run("«a»", c["code-block"], c["code-block"])).toBe("«a»");
    expect(run("|", c["code-block"])).toBe("```\n|\n```");
    expect(run("«```\na\n```»", c["code-block"])).toBe("«a»");
  });

  it("horizontal rule goes below the line", () => {
    expect(run("a|", c["horizontal-rule"])).toBe("a\n\n---\n|");
    expect(run("|", c["horizontal-rule"])).toBe("---\n|");
    expect(run("a\n|", c["horizontal-rule"])).toBe("a\n\n---\n|");
  });

  it("insert link wraps the selection", () => {
    expect(run("«x»", c["insert-link"])).toBe("[x](|)");
    expect(run("|", c["insert-link"])).toBe("[|]()");
  });

  it("pasting a URL over a selection makes a link", () => {
    const state = make("a «x» b");
    expect(show(state.update(pasteLink(state, "https://venus.dev/a")!).state)).toBe("a [x](https://venus.dev/a)| b");
    expect(pasteLink(make("a|"), "https://venus.dev")).toBeNull();
    expect(pasteLink(state, "not a url")).toBeNull();
  });
});

describe("lines and editing", () => {
  it("Enter continues a list, Shift+Enter does not", () => {
    expect(run("- a|", c["newline-continue"])).toBe("- a\n- |");
    expect(run("> a|", c["newline-continue"])).toBe("> a\n> |");
    expect(run("- a|", c["newline-plain"])).toBe("- a\n|");
  });

  it("inserts blank lines below and above", () => {
    expect(run("a|b\nc", c["blank-line-below"])).toBe("ab\n|\nc");
    expect(run("  a|", c["line-above"])).toBe("  |\n  a");
  });

  it("indents and unindents", () => {
    expect(run("a|", c.indent)).toBe("  a|");
    expect(run("  a|", c.unindent)).toBe("a|");
  });

  it("moves and copies lines", () => {
    expect(run("a\nb|", c["move-line-up"])).toBe("b|\na");
    expect(run("a|\nb", c["move-line-down"])).toBe("b\na|");
    expect(run("a|\nb", c["copy-line-down"])).toBe("a\na|\nb");
    expect(run("a|\nb", c["copy-line-up"])).toBe("a|\na\nb");
  });

  it("selects the line", () => {
    expect(run("a|b\nc", c["select-line"])).toBe("«ab\n»c");
  });

  it("joins lines", () => {
    expect(run("a|\n  b\nc", c["join-lines"])).toBe("a| b\nc");
    expect(run("«a\nb\nc»", c["join-lines"])).toBe("«a b c»");
    expect(run("a|", c["join-lines"])).toBe("a|");
  });

  it("sorts and reverse sorts lines", () => {
    expect(run("c\na\nb|", c["sort-lines"])).toBe("a\nb\nc|");
    expect(run("c\na\nb|", c["reverse-sort-lines"])).toBe("c\nb\na|");
    expect(run("«c\na»\nb", c["sort-lines"])).toBe("«a\nc»\nb");
  });

  it("undoes and redoes edits and selections", () => {
    expect(run("«x»", c.bold, c.undo)).toBe("«x»");
    expect(run("«x»", c.bold, c.undo, c.redo)).toBe("**«x»**");
    let state = make("a|b");
    state = state.update({ selection: { anchor: 0 } }).state;
    expect(show(apply(state, c["undo-selection"]))).toBe("a|b");
    expect(show(apply(state, c["undo-selection"], c["redo-selection"]))).toBe("|ab");
  });
});
