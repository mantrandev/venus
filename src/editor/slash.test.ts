import { CompletionContext } from "@codemirror/autocomplete";
import { ensureSyntaxTree } from "@codemirror/language";
import { markdown, markdownLanguage } from "@codemirror/lang-markdown";
import { EditorSelection, EditorState } from "@codemirror/state";
import { describe, expect, it } from "vitest";
import { slashItems, slashSource, slashSpec } from "./slash";

function make(input: string, readOnly = false) {
  const state = EditorState.create({
    doc: input.replace("‸", ""),
    selection: EditorSelection.single(input.indexOf("‸")),
    extensions: [markdown({ base: markdownLanguage }), EditorState.readOnly.of(readOnly)],
  });
  ensureSyntaxTree(state, state.doc.length, 1000);
  return state;
}

function show(state: EditorState) {
  const head = state.selection.main.head;
  const doc = state.doc.toString();
  return doc.slice(0, head) + "‸" + doc.slice(head);
}

function source(input: string, readOnly = false) {
  const state = make(input, readOnly);
  return slashSource(new CompletionContext(state, state.selection.main.head, false));
}

function pick(input: string, label: string) {
  const state = make(input);
  const head = state.selection.main.head;
  const item = slashItems.find((i) => i.label === label)!;
  return show(state.update(slashSpec(state, state.doc.lineAt(head).from, head, item.command)).state);
}

describe("slash source", () => {
  it("opens for a slash that starts the line", () => {
    expect(source("/‸")?.from).toBe(1);
    expect(source("/‸")?.options.length).toBe(slashItems.length);
    expect(source("a\n/he‸")?.from).toBe(3);
  });

  it("stays closed anywhere else", () => {
    expect(source("‸")).toBeNull();
    expect(source("a /‸")).toBeNull();
    expect(source(" /‸")).toBeNull();
    expect(source("/he‸ tail")).toBeNull();
    expect(source("/a/‸")).toBeNull();
    expect(source("```\n/‸\n```")).toBeNull();
    expect(source("/‸", true)).toBeNull();
  });
});

describe("slash apply", () => {
  it("replaces the slash word with the block", () => {
    expect(pick("a\n\n/he‸\n\nb", "Heading 2")).toBe("a\n\n## ‸\n\nb");
    expect(pick("/‸", "Task list")).toBe("- [ ] ‸");
    expect(pick("/‸", "Numbered list")).toBe("1. ‸");
    expect(pick("/‸", "Blockquote")).toBe("> ‸");
    expect(pick("/co‸", "Code block")).toBe("```\n‸\n```");
    expect(pick("/‸", "Link")).toBe("[‸]()");
  });

  it("keeps a blank line between text and a rule or table", () => {
    expect(pick("a\n/hr‸", "Horizontal rule")).toBe("a\n\n---\n‸");
    expect(pick("a\n/t‸", "Table")).toBe("a\n\n| ‸    |     |\n| --- | --- |\n|     |     |");
    expect(pick("/t‸", "Table")).toBe("| ‸    |     |\n| --- | --- |\n|     |     |");
  });

  it("is one transaction marked as a completion", () => {
    const state = make("/he‸");
    const spec = slashSpec(state, 0, 3, slashItems[0].command);
    expect(spec.userEvent).toBe("input.complete");
    expect(spec.scrollIntoView).toBe(true);
  });

  it("only removes the slash word when the command refuses", () => {
    const state = make("/x‸");
    expect(show(state.update(slashSpec(state, 0, 2, () => false)).state)).toBe("‸");
  });
});
