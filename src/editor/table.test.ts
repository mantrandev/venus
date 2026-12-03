import { markdown, markdownLanguage } from "@codemirror/lang-markdown";
import { EditorSelection, EditorState, type StateCommand } from "@codemirror/state";
import { describe, expect, it } from "vitest";
import { tableCommands as t } from "./table";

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

  it("wraps to the next row and appends a row after the last cell", () => {
    expect(run(at("bb"), t["table-next-cell"])).toBe(lines("| a   | bb  |", "| --- | :-: |", "| «ccc» |  d  |"));
    expect(run(at("d |"), t["table-next-cell"])).toBe(lines("| a   | bb  |", "| --- | :-: |", "| ccc |  d  |", "| ‸    |     |"));
  });

  it("goes back a cell on Shift+Tab and stops at the first cell", () => {
    expect(run(at("ccc"), t["table-previous-cell"])).toBe(lines("| a   | «bb»  |", "| --- | :-: |", "| ccc |  d  |"));
    expect(run(at("a |"), t["table-previous-cell"])).toBe(lines("| «a»   | bb  |", "| --- | :-: |", "| ccc |  d  |"));
  });

  it("moves down a row on Enter and appends at the end", () => {
    expect(run(at("bb"), t["table-next-row"])).toBe(lines("| a   | bb  |", "| --- | :-: |", "| ccc |  «d»  |"));
    expect(run(at("ccc"), t["table-next-row"])).toBe(lines("| a   | bb  |", "| --- | :-: |", "| ccc |  d  |", "| ‸    |     |"));
  });

  it("moves by cell and clamps at the edges", () => {
    expect(run(at("ccc"), t["table-cell-up"])).toBe(lines("| «a»   | bb  |", "| --- | :-: |", "| ccc |  d  |"));
    expect(run(at("ccc"), t["table-cell-right"])).toBe(lines("| a   | bb  |", "| --- | :-: |", "| ccc |  «d»  |"));
    expect(run(at("ccc"), t["table-cell-left"])).toBe(lines("| a   | bb  |", "| --- | :-: |", "| «ccc» |  d  |"));
    expect(run(at("a |"), t["table-cell-down"])).toBe(lines("| a   | bb  |", "| --- | :-: |", "| «ccc» |  d  |"));
  });

  it("inserts a row below and leaves the table", () => {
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
