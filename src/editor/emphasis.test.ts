import { markdown, markdownLanguage } from "@codemirror/lang-markdown";
import { HighlightStyle } from "@codemirror/language";
import { EditorSelection, EditorState } from "@codemirror/state";
import { tags as t } from "@lezer/highlight";
import { describe, expect, it } from "vitest";
import { typingEmphasis } from "./emphasis";

const style = HighlightStyle.define([
  { tag: t.emphasis, fontStyle: "italic" },
  { tag: t.strong, fontWeight: "600" },
  { tag: t.strikethrough, textDecoration: "line-through" },
  { tag: t.processingInstruction, color: "gray" },
]);
const field = typingEmphasis(style);
const names = new Map([
  [style.style([t.emphasis]), "em"],
  [style.style([t.strong]), "strong"],
  [style.style([t.strikethrough]), "strike"],
  [style.style([t.processingInstruction]), "mark"],
]);

function marks(input: string) {
  const doc = input.replace("|", "");
  const state = EditorState.create({
    doc,
    selection: EditorSelection.single(input.indexOf("|")),
    extensions: [markdown({ base: markdownLanguage }), field],
  });
  const out: string[] = [];
  state.field(field).between(0, doc.length, (from, to, d) => {
    out.push(`${names.get(d.spec.class)}:${doc.slice(from, to)}`);
  });
  return out;
}

describe("typing emphasis", () => {
  it("keeps the format while a space sits before the closing marks", () => {
    expect(marks("a **b |** c")).toEqual(["strong:**b **", "mark:**", "mark:**"]);
    expect(marks("*b  |*")).toEqual(["em:*b  *", "mark:*", "mark:*"]);
    expect(marks("~~b |~~")).toEqual(["strike:~~b ~~", "mark:~~", "mark:~~"]);
    expect(marks("- **x** **b |**")).toEqual(["strong:**b **", "mark:**", "mark:**"]);
  });

  it("adds nothing when the text already parses or the cursor moves away", () => {
    expect(marks("**b|**")).toEqual([]);
    expect(marks("**b **|")).toEqual([]);
    expect(marks("|**b **")).toEqual([]);
    expect(marks("2 * 3 |* 4")).toEqual([]);
  });

  it("ignores code", () => {
    expect(marks("`**b |**`")).toEqual([]);
    expect(marks("```\n**b |**\n```")).toEqual([]);
  });
});
