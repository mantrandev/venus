import { syntaxTree } from "@codemirror/language";
import { EditorSelection, type EditorState, type Range, type StateCommand } from "@codemirror/state";
import { Decoration, EditorView, ViewPlugin, WidgetType, type DecorationSet, type ViewUpdate } from "@codemirror/view";

const copyIcon =
  '<svg class="ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="5.5" y="5.5" width="8" height="8" rx="1.5"/><path d="M10.5 5.5V4A1.5 1.5 0 009 2.5H4A1.5 1.5 0 002.5 4v5A1.5 1.5 0 004 10.5h1.5"/></svg>';
const checkIcon =
  '<svg class="ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8.5l3.2 3.2L13 4.5"/></svg>';

export function codeText(state: EditorState, from: number, to: number) {
  const first = state.doc.lineAt(from);
  const last = state.doc.lineAt(to);
  const closed = last.number > first.number && /^\s*(`{3,}|~{3,})\s*$/.test(last.text);
  const end = closed ? last.from - 1 : last.to;
  return first.to + 1 <= end ? state.sliceDoc(first.to + 1, end) : "";
}

class CopyWidget extends WidgetType {
  constructor(
    readonly from: number,
    readonly to: number,
  ) {
    super();
  }

  eq(other: CopyWidget) {
    return other.from === this.from && other.to === this.to;
  }

  toDOM(view: EditorView) {
    const button = document.createElement("button");
    button.className = "cm-codeblock-copy";
    button.title = "Copy code";
    button.setAttribute("aria-label", "Copy code");
    button.innerHTML = copyIcon;
    button.onmousedown = (e) => e.preventDefault();
    button.onclick = () => {
      navigator.clipboard.writeText(codeText(view.state, this.from, this.to)).then(() => {
        button.innerHTML = checkIcon;
        setTimeout(() => (button.innerHTML = copyIcon), 1000);
      }, console.error);
    };
    return button;
  }

  ignoreEvent() {
    return true;
  }
}

const begin = Decoration.line({ class: "cm-codeblock cm-codeblock-begin" });
const middle = Decoration.line({ class: "cm-codeblock", attributes: { spellcheck: "false", autocorrect: "off" } });
const end = Decoration.line({ class: "cm-codeblock cm-codeblock-end" });
const single = Decoration.line({ class: "cm-codeblock cm-codeblock-begin cm-codeblock-end" });

function build(view: EditorView) {
  const { state } = view;
  const head = state.selection.main.head;
  const out: Range<Decoration>[] = [];
  for (const range of view.visibleRanges) {
    syntaxTree(state).iterate({
      from: range.from,
      to: range.to,
      enter: (node) => {
        if (node.name !== "FencedCode") return;
        const first = state.doc.lineAt(node.from).number;
        const last = state.doc.lineAt(node.to).number;
        for (let n = first; n <= last; n++) {
          const line = state.doc.line(n);
          out.push((first === last ? single : n === first ? begin : n === last ? end : middle).range(line.from));
          if (n === first && head >= node.from && head <= node.to) {
            out.push(Decoration.widget({ widget: new CopyWidget(node.from, node.to), side: 1 }).range(line.to));
          }
        }
        return false;
      },
    });
  }
  return Decoration.set(out, true);
}

export const codeBlocks = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet;

    constructor(view: EditorView) {
      this.decorations = build(view);
    }

    update(update: ViewUpdate) {
      if (update.docChanged || update.viewportChanged || update.selectionSet || syntaxTree(update.state) !== syntaxTree(update.startState)) {
        this.decorations = build(update.view);
      }
    }
  },
  { decorations: (plugin) => plugin.decorations },
);

export const closeFence: StateCommand = ({ state, dispatch }) => {
  const range = state.selection.main;
  if (state.readOnly || state.selection.ranges.length > 1 || !range.empty) return false;
  const line = state.doc.lineAt(range.head);
  const open = /^(\s*)(`{3,}|~{3,})[^`]*$/.exec(line.text);
  if (!open || range.head !== line.to) return false;
  let node: ReturnType<ReturnType<typeof syntaxTree>["resolveInner"]> | null = syntaxTree(state).resolveInner(line.from, 1);
  while (node && node.name !== "FencedCode") node = node.parent;
  if (!node || state.doc.lineAt(node.from).number !== line.number) return false;
  const last = state.doc.lineAt(node.to);
  if (last.number !== line.number && /^\s*(`{3,}|~{3,})\s*$/.test(last.text)) return false;
  const [, indent, fence] = open;
  dispatch(
    state.update({
      changes: { from: range.head, insert: `\n${indent}\n${indent}${fence}` },
      selection: EditorSelection.cursor(range.head + 1 + indent.length),
      scrollIntoView: true,
      userEvent: "input",
    }),
  );
  return true;
};
