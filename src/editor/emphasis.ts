import { markdownLanguage } from "@codemirror/lang-markdown";
import { syntaxTree, type HighlightStyle } from "@codemirror/language";
import { StateField, type EditorState, type Range } from "@codemirror/state";
import { Decoration, EditorView, type DecorationSet } from "@codemirror/view";
import { tags as t } from "@lezer/highlight";

const formats = { Emphasis: t.emphasis, StrongEmphasis: t.strong, Strikethrough: t.strikethrough } as const;
const marks = new Set(["EmphasisMark", "StrikethroughMark"]);

function inCode(state: EditorState, pos: number) {
  let n = syntaxTree(state).resolveInner(pos, -1);
  while (!/Code|HTML|Comment/.test(n.name)) {
    if (!n.parent) return false;
    n = n.parent;
  }
  return true;
}

function pending(state: EditorState, style: HighlightStyle): DecorationSet {
  const r = state.selection.main;
  if (!r.empty) return Decoration.none;
  const line = state.doc.lineAt(r.head);
  const at = r.head - line.from;
  const ws = /\s+$/.exec(line.text.slice(0, at))?.[0].length ?? 0;
  if (!ws || !/^[*_~]/.test(line.text.slice(at)) || inCode(state, r.head)) return Decoration.none;
  const cut = at - ws;
  const map = (p: number) => line.from + (p < cut ? p : p + ws);
  const spans = (n: { name: string; from: number; to: number }) => n.name in formats && n.from < cut && n.to > cut;
  const ranges: Range<Decoration>[] = [];
  const add = (cls: string | null, from: number, to: number) => cls && ranges.push(Decoration.mark({ class: cls }).range(map(from), map(to)));
  markdownLanguage.parser.parse(line.text.slice(0, cut) + line.text.slice(at)).iterate({
    enter: (n) => {
      if (spans(n)) add(style.style([formats[n.name as keyof typeof formats]]), n.from, n.to);
      else if (marks.has(n.name) && n.node.parent && spans(n.node.parent)) add(style.style([t.processingInstruction]), n.from, n.to);
    },
  });
  return Decoration.set(ranges, true);
}

export const typingEmphasis = (style: HighlightStyle) =>
  StateField.define<DecorationSet>({
    create: (state) => pending(state, style),
    update: (value, tr) => (tr.docChanged || tr.selection ? pending(tr.state, style) : value),
    provide: (f) => EditorView.decorations.from(f),
  });
