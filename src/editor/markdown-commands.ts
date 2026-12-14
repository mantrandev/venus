import { closeFence } from "./codeblock";
import {
  copyLineDown,
  copyLineUp,
  indentLess,
  indentMore,
  insertBlankLine,
  insertNewline,
  moveLineDown,
  moveLineUp,
  redo,
  redoSelection,
  selectLine,
  undo,
  undoSelection,
} from "@codemirror/commands";
import { insertNewlineContinueMarkup } from "@codemirror/lang-markdown";
import { syntaxTree } from "@codemirror/language";
import { EditorSelection, type ChangeSpec, type EditorState, type Line, type SelectionRange, type StateCommand, type TransactionSpec } from "@codemirror/state";

const edit =
  (make: (state: EditorState) => TransactionSpec | null): StateCommand =>
  ({ state, dispatch }) => {
    if (state.readOnly) return false;
    const spec = make(state);
    if (!spec) return false;
    dispatch(state.update(spec, { scrollIntoView: true, userEvent: "input" }));
    return true;
  };

function run(state: EditorState, from: number, step: 1 | -1, ch: string) {
  let n = 0;
  for (let i = step > 0 ? from : from - 1; i >= 0 && i < state.doc.length && state.sliceDoc(i, i + 1) === ch; i += step) n++;
  return n;
}

const wrapped = (n: number, marker: string) => (marker === "*" ? n % 2 === 1 : n >= marker.length);

function formatted(state: EditorState, r: SelectionRange, name: string) {
  let found: { from: number; to: number } | null = null;
  syntaxTree(state).iterate({
    from: r.from,
    to: r.to,
    enter: ({ name: type, from, to }) => {
      if (!found && type === name && (r.empty || (from < r.to && to > r.from))) found = { from, to };
      return !found;
    },
  });
  return found as { from: number; to: number } | null;
}

function toggleInline(marker: string, name: string) {
  const ch = marker[0];
  const len = marker.length;
  return edit((state) =>
    state.changeByRange((r) => {
      const lead = Math.min(run(state, r.from, 1, ch), r.to - r.from);
      const trail = run(state, r.to, -1, ch);
      if (r.to - r.from >= 2 * len && lead < r.to - r.from && wrapped(Math.min(lead, trail), marker)) {
        return {
          changes: [{ from: r.from, to: r.from + len }, { from: r.to - len, to: r.to }],
          range: EditorSelection.range(r.from, r.to - 2 * len),
        };
      }
      if (wrapped(Math.min(run(state, r.from, -1, ch), run(state, r.to, 1, ch)), marker)) {
        return {
          changes: [{ from: r.from - len, to: r.from }, { from: r.to, to: r.to + len }],
          range: EditorSelection.range(r.from - len, r.to - len),
        };
      }
      const node = formatted(state, r, name);
      if (node) {
        return {
          changes: [{ from: node.from, to: node.from + len }, { from: node.to - len, to: node.to }],
          range: EditorSelection.range(node.from, node.to - 2 * len),
        };
      }
      return {
        changes: [{ from: r.from, insert: marker }, { from: r.to, insert: marker }],
        range: EditorSelection.range(r.from + len, r.to + len),
      };
    }),
  );
}

export const bold = toggleInline("**", "StrongEmphasis");
export const italic = toggleInline("*", "Emphasis");
export const strikethrough = toggleInline("~~", "Strikethrough");
const code = toggleInline("`", "InlineCode");
export const inlineCode: StateCommand = (target) => target.state.selection.ranges.some((r) => !r.empty) && code(target);

function selectedLines(state: EditorState) {
  const seen = new Set<number>();
  const lines: Line[] = [];
  for (const r of state.selection.ranges) {
    const end = r.to > r.from && state.doc.lineAt(r.to).from === r.to ? r.to - 1 : r.to;
    for (let n = state.doc.lineAt(r.from).number; n <= state.doc.lineAt(end).number; n++) {
      if (!seen.has(n)) lines.push(state.doc.line(n));
      seen.add(n);
    }
  }
  return lines;
}

function toggleLines(is: RegExp, strip: RegExp, make: (i: number) => string) {
  return edit((state) => {
    const lines = selectedLines(state);
    const off = lines.every((l) => is.test(l.text));
    const changes = state.changes(
      lines.map((l, i) => {
        const m = strip.exec(l.text)!;
        return { from: l.from + m[1].length, to: l.from + m[0].length, insert: off ? "" : make(i) };
      }),
    );
    return { changes, selection: state.selection.map(changes, 1) };
  });
}

const listPrefix = /^(\s*)(?:(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s+)?)?/;

export const heading = (n: number) => toggleLines(new RegExp(`^#{${n}} `), /^()(?:#{1,6} )?/, () => "#".repeat(n) + " ");
export const bulletList = toggleLines(/^\s*[-*+]\s+(?!\[[ xX]\]\s)/, listPrefix, () => "- ");
export const numberedList = toggleLines(/^\s*\d+[.)]\s+(?!\[[ xX]\]\s)/, listPrefix, (i) => `${i + 1}. `);
export const taskList = toggleLines(/^\s*(?:[-*+]|\d+[.)])\s+\[[ xX]\]\s/, listPrefix, () => "- [ ] ");
export const blockquote = toggleLines(/^>/, /^()(?:> ?)?/, () => "> ");

const fence = (l: Line) => /^\s*(```|~~~)/.test(l.text);

export const codeBlock = edit((state) => {
  const { doc } = state;
  const r = state.selection.main;
  const first = doc.lineAt(r.from);
  const last = doc.lineAt(r.to);
  const drop = (a: Line, b: Line): TransactionSpec => ({
    changes: [
      { from: a.from, to: Math.min(a.to + 1, doc.length) },
      { from: Math.max(b.from - 1, a.to + 1), to: b.to },
    ],
  });
  if (first.number < last.number && fence(first) && fence(last)) return drop(first, last);
  if (first.number > 1 && last.number < doc.lines) {
    const above = doc.line(first.number - 1);
    const below = doc.line(last.number + 1);
    let open = 0;
    for (let n = 1; n < above.number; n++) if (fence(doc.line(n))) open++;
    if (fence(above) && fence(below) && open % 2 === 0) return drop(above, below);
  }
  return {
    changes: [{ from: first.from, insert: "```\n" }, { from: last.to, insert: "\n```" }],
    selection: EditorSelection.range(r.anchor + 4, r.head + 4),
  };
});

export const horizontalRule = edit((state) => {
  const line = state.doc.lineAt(state.selection.main.head);
  const above = line.number > 1 ? state.doc.line(line.number - 1) : null;
  const insert = line.length ? "\n\n---\n" : above?.length ? "\n---\n" : "---\n";
  return { changes: { from: line.to, insert }, selection: EditorSelection.cursor(line.to + insert.length) };
});

export const insertLink = edit((state) =>
  state.changeByRange((r) => {
    const text = state.sliceDoc(r.from, r.to);
    return {
      changes: { from: r.from, to: r.to, insert: `[${text}]()` },
      range: EditorSelection.cursor(r.empty ? r.from + 1 : r.from + text.length + 3),
    };
  }),
);

const url = /^https?:\/\/\S+$/;

export function pasteLink(state: EditorState, text: string): TransactionSpec | null {
  const link = text.trim();
  const ranges = state.selection.ranges;
  if (state.readOnly || !url.test(link) || ranges.some((r) => r.empty || url.test(state.sliceDoc(r.from, r.to)))) return null;
  return state.changeByRange((r) => {
    const insert = `[${state.sliceDoc(r.from, r.to)}](${link})`;
    return { changes: { from: r.from, to: r.to, insert }, range: EditorSelection.cursor(r.from + insert.length) };
  });
}

export const insertLineAbove = edit((state) =>
  state.changeByRange((r) => {
    const line = state.doc.lineAt(r.head);
    const indent = /^\s*/.exec(line.text)![0];
    return { changes: { from: line.from, insert: indent + "\n" }, range: EditorSelection.cursor(line.from + indent.length) };
  }),
);

export const joinLines = edit((state) => {
  const { doc } = state;
  const done = new Set<number>();
  const changes: ChangeSpec[] = [];
  for (const r of state.selection.ranges) {
    const a = doc.lineAt(r.from).number;
    const b = Math.max(doc.lineAt(r.to).number, a + 1);
    for (let n = a; n < b && n < doc.lines; n++) {
      if (done.has(n)) continue;
      done.add(n);
      const line = doc.line(n);
      const next = doc.line(n + 1);
      const text = line.text.trimEnd();
      const lead = /^\s*/.exec(next.text)![0].length;
      changes.push({ from: line.from + text.length, to: next.from + lead, insert: text && next.length > lead ? " " : "" });
    }
  }
  return changes.length ? { changes } : null;
});

const sortBy = (reverse: boolean, insensitive = false) =>
  edit((state) => {
    const r = state.selection.main;
    const from = r.empty ? 0 : state.doc.lineAt(r.from).from;
    const to = r.empty ? state.doc.length : state.doc.lineAt(state.doc.lineAt(r.to).from === r.to ? r.to - 1 : r.to).to;
    const sorted = state
      .sliceDoc(from, to)
      .split("\n")
      .sort((x, y) => x.localeCompare(y, undefined, insensitive ? { sensitivity: "accent" } : undefined));
    if (reverse) sorted.reverse();
    return { changes: { from, to, insert: sorted.join("\n") }, selection: r.empty ? r : EditorSelection.range(from, to) };
  });

export const sortLines = sortBy(false);
export const reverseSortLines = sortBy(true);

export const editorCommands: Record<string, StateCommand> = {
  bold,
  italic,
  strikethrough,
  "inline-code": inlineCode,
  "heading-1": heading(1),
  "heading-2": heading(2),
  "heading-3": heading(3),
  "heading-4": heading(4),
  "bullet-list": bulletList,
  "numbered-list": numberedList,
  "task-list": taskList,
  blockquote,
  "code-block": codeBlock,
  "horizontal-rule": horizontalRule,
  "insert-link": insertLink,
  "newline-continue": (target) => closeFence(target) || insertNewlineContinueMarkup(target),
  "newline-plain": insertNewline,
  "blank-line-below": insertBlankLine,
  "line-above": insertLineAbove,
  indent: indentMore,
  unindent: indentLess,
  "move-line-up": moveLineUp,
  "move-line-down": moveLineDown,
  "copy-line-up": copyLineUp,
  "copy-line-down": copyLineDown,
  "select-line": selectLine,
  "join-lines": joinLines,
  "sort-lines": sortLines,
  "reverse-sort-lines": reverseSortLines,
  "sort-lines-insensitive": sortBy(false, true),
  "reverse-sort-lines-insensitive": sortBy(true, true),
  undo,
  redo,
  "undo-selection": undoSelection,
  "redo-selection": redoSelection,
};
