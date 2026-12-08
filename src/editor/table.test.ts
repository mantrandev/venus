import { markdown, markdownLanguage } from "@codemirror/lang-markdown";
import { EditorSelection, EditorState, type StateCommand } from "@codemirror/state";
import { describe, expect, it } from "vitest";
import { insertTable, tableCommands as t } from "./table";

function make(input: string, readOnly = false) {
  const a = input.indexOf("«");
  const doc = input.replace(/[«»‸]/g, "");
  const selection = a >= 0 ? EditorSelection.single(a, input.indexOf("»") - 1) : EditorSelection.single(Math.max(input.indexOf("‸"), 0));
  return EditorState.create({ doc, selection, extensions: [markdown({ base: markdownLanguage }), EditorState.readOnly.of(readOnly)] });
}

function show(state: EditorState) {
  const { from, to } = state.selection.main;
  const doc = state.doc.toString();
  return from === to ? doc.slice(0, from) + "‸" + doc.slice(from) : doc.slice(0, from) + "«" + doc.slice(from, to) + "»" + doc.slice(to);
}

function run(input: string, ...cmds: StateCommand[]) {
  let state = make(input);
  for (const cmd of cmds) cmd({ state, dispatch: (tr) => (state = tr.state) });
  return show(state);
}

const lines = (...l: string[]) => l.join("\n");

const table = lines("| a | bb |", "| --- | :-: |", "| ccc | d |");

const at = (marker: string) => table.replace(marker, marker[0] === "|" ? marker : "‸" + marker);

describe("table navigation", () => {
  it("formats and selects the next cell on Tab", () => {
    expect(run(at("a |"), t["table-next-cell"])).toBe(lines("| a   | «bb»  |", "| --- | :-: |", "| ccc |  d  |"));
  });

  it("moves to the next row on Tab from the last column", () => {
    expect(run(at("bb"), t["table-next-cell"])).toBe(lines("| a   | bb  |", "| --- | :-: |", "| «ccc» |  d  |"));
  });

  it("appends a row on Tab from the last cell", () => {
    expect(run(at("d |"), t["table-next-cell"])).toBe(lines("| a   | bb  |", "| --- | :-: |", "| ccc |  d  |", "| ‸    |     |"));
  });

  it("widens the table when a body row has an extra cell", () => {
    expect(run(lines("| a | b |", "| --- | --- |", "| c‸ | d | e |"), t["table-next-cell"])).toBe(
      lines("| a   | b   |     |", "| --- | --- | --- |", "| c   | «d»   | e   |"),
    );
  });

  it("goes back a cell on Shift+Tab and stops at the first cell", () => {
    expect(run(at("ccc"), t["table-previous-cell"])).toBe(lines("| a   | «bb»  |", "| --- | :-: |", "| ccc |  d  |"));
    expect(run(at("a |"), t["table-previous-cell"])).toBe(lines("| «a»   | bb  |", "| --- | :-: |", "| ccc |  d  |"));
  });

  it("moves to the first column of the next row on Enter and appends at the end", () => {
    expect(run(at("bb"), t["table-next-row"])).toBe(lines("| a   | bb  |", "| --- | :-: |", "| «ccc» |  d  |"));
    expect(run(at("d |"), t["table-next-row"])).toBe(lines("| a   | bb  |", "| --- | :-: |", "| ccc |  d  |", "| ‸    |     |"));
    expect(run(table + "‸", t["table-next-row"])).toBe(lines("| a   | bb  |", "| --- | :-: |", "| ccc |  d  |", "| ‸    |     |"));
  });

  it("moves by cell and clamps at the edges", () => {
    expect(run(at("ccc"), t["table-cell-up"])).toBe(lines("| «a»   | bb  |", "| --- | :-: |", "| ccc |  d  |"));
    expect(run(at("ccc"), t["table-cell-right"])).toBe(lines("| a   | bb  |", "| --- | :-: |", "| ccc |  «d»  |"));
    expect(run(at("ccc"), t["table-cell-left"])).toBe(lines("| a   | bb  |", "| --- | :-: |", "| «ccc» |  d  |"));
    expect(run(at("a |"), t["table-cell-down"])).toBe(lines("| a   | bb  |", "| --- | :-: |", "| «ccc» |  d  |"));
  });

  it("inserts a row above and leaves the table", () => {
    expect(run(at("d |"), t["table-insert-row"])).toBe(lines("| a   | bb  |", "| --- | :-: |", "| ‸    |     |", "| ccc |  d  |"));
    expect(run(at("a |"), t["table-insert-row"])).toBe(lines("| a   | bb  |", "| --- | :-: |", "| ‸    |     |", "| ccc |  d  |"));
    expect(run(at("a |") + "\n\ntail", t["table-leave"])).toBe(lines("| a   | bb  |", "| --- | :-: |", "| ccc |  d  |", "‸", "", "tail"));
  });
});

describe("table structure", () => {
  it("aligns the current column", () => {
    expect(run(at("a |"), t["table-align-right"])).toBe(lines("|   ‸a | bb  |", "| --: | :-: |", "| ccc |  d  |"));
    expect(run(at("d |"), t["table-align-left"])).toBe(lines("| a   | bb  |", "| --- | :-- |", "| ccc | ‸d   |"));
    expect(run(at("d |"), t["table-align-none"])).toBe(lines("| a   | bb  |", "| --- | --- |", "| ccc | ‸d   |"));
    expect(run(at("a |"), t["table-align-center"])).toBe(lines("|  ‸a  | bb  |", "| :-: | :-: |", "| ccc |  d  |"));
  });

  it("moves body rows but never the header", () => {
    const three = lines("| h |", "| - |", "| x |", "| y |");
    expect(run(three.replace("y", "‸y"), t["table-row-up"])).toBe(lines("| h   |", "| --- |", "| ‸y   |", "| x   |"));
    expect(run(three.replace("x", "‸x"), t["table-row-down"])).toBe(lines("| h   |", "| --- |", "| y   |", "| ‸x   |"));
    expect(run(three.replace("x", "‸x"), t["table-row-up"])).toBe(three.replace("x", "‸x"));
  });

  it("moves and deletes columns", () => {
    expect(run(at("ccc"), t["table-column-right"])).toBe(lines("| bb  | a   |", "| :-: | --- |", "|  d  | ‸ccc |"));
    expect(run(at("d |"), t["table-column-left"])).toBe(lines("| bb  | a   |", "| :-: | --- |", "|  ‸d  | ccc |"));
    expect(run(at("d |"), t["table-column-right"])).toBe(at("d |"));
    expect(run(at("d |"), t["table-delete-column"])).toBe(lines("| a   |", "| --- |", "| ‸ccc |"));
    expect(run(lines("| ‸a |", "| - |"), t["table-delete-column"])).toBe(lines("| ‸a |", "| - |"));
  });

  it("measures wide characters as two columns", () => {
    expect(run(lines("| ‸a | b |", "| - | - |", "| 漢字 | Việt |"), t["table-align-none"])).toBe(
      lines("| ‸a    | b    |", "| ---- | ---- |", "| 漢字 | Việt |"),
    );
  });
});

describe("adding a column and deleting a row", () => {
  it("inserts a column to the right of the current one", () => {
    expect(run(at("a |"), t["table-insert-column"])).toBe(lines("| a   | ‸    | bb  |", "| --- | --- | :-: |", "| ccc |     |  d  |"));
    expect(run(at("d |"), t["table-insert-column"])).toBe(lines("| a   | bb  |     |", "| --- | :-: | --- |", "| ccc |  d  | ‸    |"));
  });

  it("deletes the current row and stays in the same column", () => {
    expect(run(lines("| a | bb |", "| --- | :-: |", "| c‸ | d |", "| e | f |"), t["table-delete-row"])).toBe(
      lines("| a   | bb  |", "| --- | :-: |", "| «e»   |  f  |"),
    );
    expect(run(at("d |"), t["table-delete-row"])).toBe(lines("| a   | «bb»  |", "| --- | :-: |"));
  });

  it("keeps the header row", () => {
    expect(t["table-delete-row"]({ state: make(at("bb")), dispatch: () => {} })).toBe(false);
  });
});

describe("a header line without a delimiter row", () => {
  it("adds columns on Tab without a delimiter row", () => {
    expect(run("| h1‸", t["table-next-cell"])).toBe("| h1  | ‸    |");
    expect(run("  | a | b |‸", t["table-next-cell"])).toBe("| a   | b   | ‸    |");
  });

  it("creates the delimiter row and a first body row on Enter", () => {
    expect(run("| a | b |‸", t["table-next-row"])).toBe(lines("| a   | b   |", "| --- | --- |", "| ‸    |     |"));
  });

  it("ignores a pipe line inside a code block", () => {
    expect(t["table-next-cell"]({ state: make(lines("```", "| a‸", "```")), dispatch: () => {} })).toBe(false);
    expect(t["table-next-row"]({ state: make(lines("    | a‸")), dispatch: () => {} })).toBe(false);
  });
});

describe("outside a table", () => {
  it("does nothing", () => {
    for (const cmd of Object.values(t)) {
      expect(cmd({ state: make("plain | text‸"), dispatch: () => {} })).toBe(false);
      expect(cmd({ state: make("| a | b |\n‸"), dispatch: () => {} })).toBe(false);
    }
  });

  it("does nothing on a read-only note", () => {
    expect(t["table-next-cell"]({ state: make(at("a |"), true), dispatch: () => {} })).toBe(false);
  });
});

describe("insert table", () => {
  const empty = lines("| ‸    |     |", "| --- | --- |", "|     |     |");

  it("inserts a two by two table with the cursor in the first cell", () => {
    expect(run("‸", insertTable)).toBe(empty);
  });

  it("keeps a blank line above", () => {
    expect(run("a‸", insertTable)).toBe(lines("a", "", empty));
    expect(run("a\n‸", insertTable)).toBe(lines("a", "", empty));
    expect(run("a\n\n‸", insertTable)).toBe(lines("a", "", empty));
  });

  it("is a table the table keys work in", () => {
    expect(run("‸", insertTable, t["table-next-cell"])).toBe(lines("|     | ‸    |", "| --- | --- |", "|     |     |"));
  });

  it("does nothing on a read-only note", () => {
    expect(insertTable({ state: make("‸", true), dispatch: () => {} })).toBe(false);
  });
});
