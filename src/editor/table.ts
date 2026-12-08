import { syntaxTree } from "@codemirror/language";
import { EditorSelection, type EditorState, type StateCommand } from "@codemirror/state";

type Align = "left" | "right" | "center" | "none";

interface Table {
  rows: string[][];
  aligns: Align[];
  delimiter: boolean;
  row: number;
  col: number;
}

interface Read extends Table {
  from: number;
  to: number;
  offset: number;
}

interface Next extends Table {
  select?: boolean;
  offset?: number;
}

function tableAt(state: EditorState) {
  const head = state.selection.main.head;
  const tree = syntaxTree(state);
  for (const side of [-1, 1] as const) {
    for (let n: ReturnType<typeof tree.resolveInner> | null = tree.resolveInner(head, side); n; n = n.parent) {
      if (n.name === "Table") return state.doc.lineAt(n.from).from === n.from ? n : null;
    }
  }
  const line = state.doc.lineAt(head);
  if (!/^\s*\|/.test(line.text)) return null;
  for (let n: ReturnType<typeof tree.resolveInner> | null = tree.resolveInner(line.from + line.text.indexOf("|"), 1); n; n = n.parent) {
    if (n.name === "Paragraph") return line;
  }
  return null;
}

function split(text: string) {
  const bars: number[] = [];
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "\\") i++;
    else if (text[i] === "|") bars.push(i);
  }
  const bounds = [-1, ...bars, text.length];
  if (bars.length && !text.slice(0, bars[0]).trim()) bounds.shift();
  if (bars.length && !text.slice(bars[bars.length - 1] + 1).trim()) bounds.pop();
  return bounds.slice(1).map((end, i) => {
    const raw = text.slice(bounds[i] + 1, end);
    return { bar: bounds[i], start: bounds[i] + 1 + (raw.length - raw.trimStart().length), text: raw.trim() };
  });
}

function read(state: EditorState): Read | null {
  const node = tableAt(state);
  if (!node) return null;
  const { doc } = state;
  const head = state.selection.main.head;
  const first = doc.lineAt(node.from).number;
  const last = doc.lineAt(node.to).number;
  const lines = Array.from({ length: last - first + 1 }, (_, i) => split(doc.line(first + i).text));
  const cols = Math.max(...lines.map((l) => l.length));
  const fill = (cells: { text: string }[]) => Array.from({ length: cols }, (_, i) => cells[i]?.text ?? "");
  const aligns = fill(lines[1] ?? []).map((d): Align => (d.startsWith(":") ? (d.endsWith(":") ? "center" : "left") : d.endsWith(":") ? "right" : "none"));
  const line = doc.lineAt(head);
  const at = head - line.from;
  const cells = lines[line.number - first];
  const col = Math.min(Math.max(cells.filter((c) => c.bar < at).length - 1, 0), cols - 1);
  const cell = cells[col];
  return {
    from: doc.line(first).from,
    to: doc.line(last).to,
    rows: [fill(lines[0]), ...lines.slice(2).map(fill)],
    aligns,
    delimiter: lines.length > 1,
    row: Math.max(line.number - first - 1, 0),
    col,
    offset: cell ? Math.min(Math.max(at - cell.start, 0), cell.text.length) : 0,
  };
}

const width = (s: string) =>
  [...s].reduce((w, ch) => w + (/\p{M}/u.test(ch) ? 0 : /[ᄀ-ᅟ⺀-꓏가-힣豈-﫿︰-﹏＀-｠￠-￦]/.test(ch) ? 2 : 1), 0);

function render({ rows, aligns, delimiter: withDelimiter }: Table) {
  const widths = aligns.map((_, c) => Math.max(3, ...rows.map((r) => width(r[c]))));
  const lead = (s: string, c: number) => {
    const gap = widths[c] - width(s);
    return aligns[c] === "right" ? gap : aligns[c] === "center" ? gap >> 1 : 0;
  };
  const pad = (s: string, c: number) => " ".repeat(lead(s, c)) + s + " ".repeat(widths[c] - width(s) - lead(s, c));
  const delimiter = widths.map((w, c) => {
    const a = aligns[c];
    return (a === "left" || a === "center" ? ":" : "-") + "-".repeat(w - 2) + (a === "right" || a === "center" ? ":" : "-");
  });
  const lines = [rows[0].map(pad), ...(withDelimiter ? [delimiter] : []), ...rows.slice(1).map((r) => r.map(pad))];
  const text = lines.map((cells) => `| ${cells.join(" | ")} |`).join("\n");
  const at = (row: number, col: number) => {
    const li = row && withDelimiter ? row + 1 : row;
    let pos = lines.slice(0, li).reduce((n, cells) => n + cells.join(" | ").length + 5, 0) + 2;
    for (let c = 0; c < col; c++) pos += lines[li][c].length + 3;
    return pos + lead(rows[row][col], col);
  };
  return { text, at };
}

function tableCommand(f: (t: Read) => Next | null): StateCommand {
  return ({ state, dispatch }) => {
    if (state.readOnly) return false;
    const t = read(state);
    const next = t && f(t);
    if (!t || !next) return false;
    const { text, at } = render(next);
    const start = t.from + at(next.row, next.col);
    const len = next.rows[next.row][next.col].length;
    const selection = next.select
      ? EditorSelection.range(start, start + len)
      : EditorSelection.cursor(start + Math.min(next.offset ?? t.offset, len));
    dispatch(state.update({ changes: { from: t.from, to: t.to, insert: text }, selection }, { scrollIntoView: true, userEvent: "input" }));
    return true;
  };
}

const emptyRow = (t: Table) => t.aligns.map(() => "");
const withRow = (t: Table, at: number) => [...t.rows.slice(0, at), emptyRow(t), ...t.rows.slice(at)];

const moveTo = (t: Table, row: number, col: number): Next => ({ ...t, row, col, select: true });

const toNextRow = (t: Table): Next => {
  const rows = t.row === t.rows.length - 1 ? withRow(t, t.rows.length) : t.rows;
  return moveTo({ ...t, rows, delimiter: true }, t.row + 1, 0);
};

export const nextCell = tableCommand((t) => {
  if (t.col < t.aligns.length - 1) return moveTo(t, t.row, t.col + 1);
  if (t.delimiter) return toNextRow(t);
  return moveTo({ ...t, rows: t.rows.map((r) => [...r, ""]), aligns: [...t.aligns, "none"] }, t.row, t.col + 1);
});

export const previousCell = tableCommand((t) => {
  if (t.col > 0) return moveTo(t, t.row, t.col - 1);
  return t.row > 0 ? moveTo(t, t.row - 1, t.aligns.length - 1) : moveTo(t, 0, 0);
});

export const nextRow = tableCommand(toNextRow);

export const insertRow = tableCommand((t) => {
  const at = Math.max(t.row, 1);
  return { ...t, rows: withRow(t, at), delimiter: true, row: at, col: 0, offset: 0 };
});

export const leaveTable: StateCommand = ({ state, dispatch }) => {
  const t = !state.readOnly && read(state);
  if (!t) return false;
  const { text } = render(t);
  const end = t.from + text.length + 1;
  dispatch(
    state.update(
      { changes: { from: t.from, to: t.to, insert: text + "\n" }, selection: EditorSelection.cursor(end) },
      { scrollIntoView: true, userEvent: "input" },
    ),
  );
  return true;
};

const clamp = (n: number, max: number) => Math.min(Math.max(n, 0), max);

export const moveCell = (dRow: number, dCol: number) =>
  tableCommand((t) => moveTo(t, clamp(t.row + dRow, t.rows.length - 1), clamp(t.col + dCol, t.aligns.length - 1)));

export const align = (a: Align) => tableCommand((t) => ({ ...t, aligns: t.aligns.map((x, c) => (c === t.col ? a : x)) }));

const swap = <T>(list: T[], i: number, j: number) => list.map((x, k) => (k === i ? list[j] : k === j ? list[i] : x));

export const moveRow = (d: number) =>
  tableCommand((t) => {
    const to = t.row + d;
    if (t.row < 1 || to < 1 || to >= t.rows.length) return null;
    return { ...t, rows: swap(t.rows, t.row, to), row: to };
  });

export const moveColumn = (d: number) =>
  tableCommand((t) => {
    const to = t.col + d;
    if (to < 0 || to >= t.aligns.length) return null;
    return { ...t, rows: t.rows.map((r) => swap(r, t.col, to)), aligns: swap(t.aligns, t.col, to), col: to };
  });

export const insertColumn = tableCommand((t) => {
  const put = <T>(list: T[], x: T) => [...list.slice(0, t.col + 1), x, ...list.slice(t.col + 1)];
  return moveTo({ ...t, rows: t.rows.map((r) => put(r, "")), aligns: put<Align>(t.aligns, "none") }, t.row, t.col + 1);
});

export const deleteRow = tableCommand((t) => {
  if (t.row < 1) return null;
  const rows = t.rows.filter((_, r) => r !== t.row);
  return moveTo({ ...t, rows }, Math.min(t.row, rows.length - 1), t.col);
});

export const deleteColumn = tableCommand((t) => {
  if (t.aligns.length < 2) return null;
  const drop = <T>(list: T[]) => list.filter((_, c) => c !== t.col);
  return { ...t, rows: t.rows.map(drop), aligns: drop(t.aligns), col: Math.min(t.col, t.aligns.length - 2), offset: 0 };
});

export const insertTable: StateCommand = ({ state, dispatch }) => {
  if (state.readOnly) return false;
  const line = state.doc.lineAt(state.selection.main.head);
  const above = line.number > 1 ? state.doc.line(line.number - 1) : null;
  const lead = line.length ? "\n\n" : above?.length ? "\n" : "";
  const insert = lead + "|     |     |\n| --- | --- |\n|     |     |";
  const changes = { from: line.to, insert };
  dispatch(state.update({ changes, selection: EditorSelection.cursor(line.to + lead.length + 2) }, { scrollIntoView: true, userEvent: "input" }));
  return true;
};

export const tableCommands: Record<string, StateCommand> = {
  "table-next-cell": nextCell,
  "table-previous-cell": previousCell,
  "table-next-row": nextRow,
  "table-insert-row": insertRow,
  "table-leave": leaveTable,
  "table-cell-left": moveCell(0, -1),
  "table-cell-right": moveCell(0, 1),
  "table-cell-up": moveCell(-1, 0),
  "table-cell-down": moveCell(1, 0),
  "table-align-left": align("left"),
  "table-align-right": align("right"),
  "table-align-center": align("center"),
  "table-align-none": align("none"),
  "table-row-up": moveRow(-1),
  "table-row-down": moveRow(1),
  "table-column-left": moveColumn(-1),
  "table-column-right": moveColumn(1),
  "table-delete-column": deleteColumn,
  "table-insert-column": insertColumn,
  "table-delete-row": deleteRow,
};
