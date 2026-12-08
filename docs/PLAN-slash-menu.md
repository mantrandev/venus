# Venus slash menu: type `/` to insert formatting

Implementation brief for an agent. Goal: typing `/` at the start of a line in the editor opens a small menu of Markdown blocks. Picking a row replaces the `/` with that block. Inkdrop has the same feature.

Nothing here is implemented yet. Build the two parts in order. Each part ends with a commit.

## Read first

- `docs/DESIGN.md`: token rules for CSS.
- `src/components/MarkdownEditor.tsx`: the CodeMirror extension list and the editor theme.
- `src/editor/markdown-commands.ts`: the formatting commands the menu runs.
- `src/editor/table.ts`: table reading, rendering and commands.
- `src/keymap.ts`: the key table. `src/commands.ts`: the command registry and `runEditorKey`.
- `src/editor/link.ts`: a small CodeMirror extension in the house style.

## Rules

1. No comments of any kind in code you write.
2. Smallest change that works. Do not refactor or reformat code this brief does not name.
3. Match the existing style: 2-space TypeScript, double quotes, long lines as in the file you edit.
4. CSS values come from tokens in `src/styles/tokens.css`. Raw values are allowed only where this brief gives one.
5. Commit after each part with the message given. Push to `main` on `origin`. No AI attribution in commit messages. Follow the commit identity rule in the user's `CLAUDE.md`.
6. Do not build or install the app into `/Applications`.
7. If a step fails in a way this brief does not cover, stop and report. Do not invent a workaround.

## Result

The menu opens under the cursor when the line is exactly `/`. It has one header, "Basic formatting", and twelve rows. A row shows a label on the left and the Markdown it stands for on the right.

| Row | Hint | Command it runs | Result on an empty line (`‸` is the cursor) |
| --- | --- | --- | --- |
| Blockquote | `>` | `blockquote` | `> ‸` |
| Bulleted list | `-` | `bullet-list` | `- ‸` |
| Code block | ```` ``` ```` | `code-block` | a fenced block with the cursor inside |
| Heading 1 | `#` | `heading-1` | `# ‸` |
| Heading 2 | `##` | `heading-2` | `## ‸` |
| Heading 3 | `###` | `heading-3` | `### ‸` |
| Heading 4 | `####` | `heading-4` | `#### ‸` |
| Horizontal rule | `---` | `horizontal-rule` | `---`, cursor on the next line |
| Link | `[]()` | `insert-link` | `[‸]()` |
| Numbered list | `1.` | `numbered-list` | `1. ‸` |
| Table | `\| --- \|` | `insert-table`, new | a 2 by 2 table, cursor in the first cell |
| Task list | `- [ ]` | `task-list` | `- [ ] ‸` |

How it behaves:

| Action | Effect |
| --- | --- |
| Type letters after `/` | Filters the rows. `/he` leaves the four headings. |
| Down, Up | Move the selection. |
| Enter, Tab, or a click | Apply the selected row. |
| Escape | Close the menu. The `/` text stays. |
| Undo once after applying | Restores the `/word` text. |
| No row matches | The menu closes. Enter then inserts a normal new line. |
| Focus leaves the editor | The menu closes. |

The menu does not open when:

- the `/` is not the first character of the line (`a /`, ` /`, `- /`)
- there is text after the cursor on that line
- the word after `/` has a character other than a letter, a digit, `_` or `-` (`/usr/`)
- the cursor is inside a code block
- the note is read-only

## Decisions

These are fixed. Do not revisit them.

1. Build on `@codemirror/autocomplete`. It is already a dependency. Add no package.
2. The menu opens at the start of a line only, as in Inkdrop.
3. Rows run the existing editor commands. The only new command is "Insert table".
4. Rows are in alphabetical order. That is CodeMirror's default, so there is no ranking code. Inkdrop does the same.
5. Labels use sentence case, like the command palette.
6. No icons. Venus has no formatting icons, and drawing nine is a separate task.
7. No "Image file" row. Venus has no attachments.
8. Menu keys go through `src/keymap.ts` in a new scope, `suggest`. CodeMirror's own completion keymap is turned off.
9. Applying a row is one transaction, so one undo reverts it.
10. Menu styles live in the editor theme in `MarkdownEditor.tsx`, next to the other `.cm-` rules.

## Facts checked against this repo

Code blocks in this brief carry a status: **run** (executed in this repo: tests passed, `tsc` clean, and the menu driven in headless Chrome) or **sketch** (written for this brief, not executed).

| Fact | Consequence |
| --- | --- |
| `runEditorKey` is a `Prec.highest` handler that takes Enter, Tab, Up and Down before anything else in the editor. | The menu keys must be routed inside `runEditorKey`. Run: with the routing in 2.3, Enter applies a row instead of adding a line. |
| CodeMirror's `acceptCompletion`, `closeCompletion` and `moveCompletionSelection` return `false` when no menu is open. | The `suggest` check can run for every key. It falls through to the table and editor scopes by itself. |
| `src/editor/table.test.ts` asserts that every entry of `tableCommands` does nothing outside a table. | `insertTable` must not go into `tableCommands`. Adding it there fails that test. |
| `horizontalRule` on an empty line directly under text gives `a\n---`. Markdown reads that as a heading "a". | Fix the command in part 1 so a blank line goes above the rule. |
| The table renderer pads every cell to at least 3 characters: an empty row is `\|     \|     \|`. | The new table uses exactly that text, so the first Tab does not reshape it. |
| `lang-markdown` installs a completion source for HTML tags by default (`completeHTMLTags`). Read in its source, not run. | Pass `override: [slashSource]` so only the slash source is active. |
| CodeMirror matches a one-letter query at the start of a label only. `/l` shows "Link". `/li` also shows the three lists. | Expected. Do not add matching code. |
| After Escape, the next typed character on the same `/word` reopens the menu. | Expected CodeMirror behaviour. Accepted. |
| The menu appears about 100 ms after the `/` is typed (`activateOnTypingDelay`). Accept keys are ignored for 75 ms after it opens (`interactionDelay`). | A UI test must wait at least 200 ms between typing and pressing Enter. |
| The link tooltip set `.cm-tooltip` to no border and a transparent background. | The menu needs its own border and background, given in 2.4. |
| Vitest runs in Node. `slash.ts` imports only CodeMirror packages and two editor modules, so the test can build a `CompletionContext` directly. | Keep `slash.ts` free of `window` and `document`. |

## How a key reaches the menu

```mermaid
flowchart LR
  K[keydown in the editor] --> R[runEditorKey]
  R --> S{key bound in scope suggest?}
  S -- yes --> C[run the CodeMirror completion command]
  C -- menu open: true --> D[done]
  C -- no menu: false --> T[table scope, then editor scope]
  S -- no --> T
```

Files:

| File | Change |
| --- | --- |
| `src/editor/slash.ts` | new: rows, trigger rule, apply, the extension |
| `src/editor/slash.test.ts` | new |
| `src/editor/table.ts` | new `insertTable` |
| `src/editor/markdown-commands.ts` | `horizontalRule` fix |
| `src/keymap.ts` | scope `suggest`, four rows |
| `src/commands.ts` | five commands, three lines in `runEditorKey` |
| `src/components/MarkdownEditor.tsx` | add the extension and the theme rules |
| `src/components/Editor.tsx` | one line of hint text |

## Part 1: insert table, and the rule fix

### 1.1 `src/editor/table.ts`

Add above `tableCommands`. Do not add it to that map. Status: run.

```ts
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
```

On a line with text the table goes below it. In both cases a blank line separates the table from text above.

### 1.2 `src/commands.ts`

- Change the import to `import { insertTable, tableCommands } from "./editor/table";`.
- Add next to `"delete-line"`. Status: run.

```ts
"insert-table": { title: "Insert table", run: inEditor(insertTable) },
```

It has a title, so the palette lists it. It has no key.

### 1.3 `src/editor/markdown-commands.ts`

Replace the body of `horizontalRule`. Status: run.

```ts
export const horizontalRule = edit((state) => {
  const line = state.doc.lineAt(state.selection.main.head);
  const above = line.number > 1 ? state.doc.line(line.number - 1) : null;
  const insert = line.length ? "\n\n---\n" : above?.length ? "\n---\n" : "---\n";
  return { changes: { from: line.to, insert }, selection: EditorSelection.cursor(line.to + insert.length) };
});
```

The two existing expectations for this command still hold.

### 1.4 Tests

`src/editor/markdown-commands.test.ts`, in "horizontal rule goes below the line", add:

```ts
expect(run("a\n|", c["horizontal-rule"])).toBe("a\n\n---\n|");
```

`src/editor/table.test.ts`: change the import to `import { insertTable, tableCommands as t } from "./table";` and append. Status: run, all pass.

```ts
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
```

Done when: `pnpm test` passes, and "Insert table" in the palette inserts a table where Tab moves between cells.

Commit: `feat: add an insert table command and keep a blank line above a rule`

## Part 2: the slash menu

### 2.1 `src/editor/slash.ts`

The whole file. Status: run.

```ts
import { autocompletion, type Completion, type CompletionContext, type CompletionResult } from "@codemirror/autocomplete";
import { syntaxTree } from "@codemirror/language";
import type { EditorState, StateCommand, TransactionSpec } from "@codemirror/state";
import { editorCommands } from "./markdown-commands";
import { insertTable } from "./table";

interface Item {
  label: string;
  detail: string;
  command: StateCommand;
}

export const slashItems: Item[] = [
  { label: "Heading 1", detail: "#", command: editorCommands["heading-1"] },
  { label: "Heading 2", detail: "##", command: editorCommands["heading-2"] },
  { label: "Heading 3", detail: "###", command: editorCommands["heading-3"] },
  { label: "Heading 4", detail: "####", command: editorCommands["heading-4"] },
  { label: "Bulleted list", detail: "-", command: editorCommands["bullet-list"] },
  { label: "Numbered list", detail: "1.", command: editorCommands["numbered-list"] },
  { label: "Task list", detail: "- [ ]", command: editorCommands["task-list"] },
  { label: "Blockquote", detail: ">", command: editorCommands.blockquote },
  { label: "Code block", detail: "```", command: editorCommands["code-block"] },
  { label: "Table", detail: "| --- |", command: insertTable },
  { label: "Horizontal rule", detail: "---", command: editorCommands["horizontal-rule"] },
  { label: "Link", detail: "[]()", command: editorCommands["insert-link"] },
];

export function slashSpec(state: EditorState, from: number, to: number, command: StateCommand): TransactionSpec {
  const cleared = state.update({ changes: { from, to } });
  let spec: TransactionSpec = { changes: cleared.changes };
  command({
    state: cleared.state,
    dispatch: (tr) => {
      spec = { changes: cleared.changes.compose(tr.changes), selection: tr.newSelection };
    },
  });
  return { ...spec, scrollIntoView: true, userEvent: "input.complete" };
}

const options: Completion[] = slashItems.map((item) => ({
  label: item.label,
  detail: item.detail,
  section: "Basic formatting",
  apply: (view, _completion, from, to) => view.dispatch(slashSpec(view.state, from - 1, to, item.command)),
}));

function inCode(state: EditorState, pos: number) {
  for (let n: ReturnType<ReturnType<typeof syntaxTree>["resolveInner"]> | null = syntaxTree(state).resolveInner(pos, -1); n; n = n.parent) {
    if (n.name === "FencedCode" || n.name === "CodeBlock") return true;
  }
  return false;
}

export function slashSource(context: CompletionContext): CompletionResult | null {
  const { state, pos } = context;
  const line = state.doc.lineAt(pos);
  if (state.readOnly || pos !== line.to || !/^\/[\w-]*$/.test(line.text) || inCode(state, pos)) return null;
  return { from: line.from + 1, options, validFor: /^[\w-]*$/ };
}

export const slashMenu = autocompletion({ override: [slashSource], defaultKeymap: false, icons: false });
```

Notes on this file:

- `slashSource` returns `from` one past the `/`, so the filter text is the word after it. `apply` gets that `from`, so the slash itself is at `from - 1`.
- `slashSpec` first builds the state without the `/word`, runs the command on it, then joins both changes into one transaction with `compose`. That is what makes it a single undo step.
- If the command returns `false`, `slashSpec` still removes the `/word`.
- `override` keeps every other completion source off. `defaultKeymap: false` leaves the keys to `src/keymap.ts`. `icons: false` removes the empty icon box.

### 2.2 `src/keymap.ts`

- Add `"suggest"` to the `Scope` union.
- Add these rows above the `table-next-cell` row. Status: run.

```ts
row("suggest-next", "suggest", "Down"),
row("suggest-prev", "suggest", "Up"),
row("suggest-accept", "suggest", ["Enter", "Tab"]),
row("suggest-close", "suggest", "Escape"),
```

The conflict tests in `src/keymap.test.ts` check per scope and must still pass.

### 2.3 `src/commands.ts`

- Import: `import { acceptCompletion, closeCompletion, moveCompletionSelection } from "@codemirror/autocomplete";`
- Add next to `"body-to-title"`. No titles, so the palette does not list them. Status: run.

```ts
"suggest-next": { run: inEditor(moveCompletionSelection(true)) },
"suggest-prev": { run: inEditor(moveCompletionSelection(false)) },
"suggest-accept": { run: inEditor(acceptCompletion) },
"suggest-close": { run: inEditor(closeCompletion) },
```

- In `runEditorKey`, add these two lines directly above the line that reads the `table` scope. Status: run.

```ts
const suggest = scope === "editor" && ownedBy(e, "suggest");
if (suggest && commands[suggest].run(view) !== false) return true;
```

### 2.4 `src/components/MarkdownEditor.tsx`

- Import `slashMenu` from `../editor/slash`.
- Add `slashMenu,` to the extension list, right after `linkTooltip,`.
- Add these rules to `theme`, right above the `".cm-link-tip"` rule. Status: run. `228px` and `50vh` are the raw values allowed here; `228px` is the width of the note menu.

```ts
  ".cm-tooltip.cm-tooltip-autocomplete": {
    padding: "var(--space-2)",
    border: "1px solid var(--border)",
    borderRadius: "var(--radius-m)",
    backgroundColor: "var(--bg-raised)",
    boxShadow: "var(--shadow)",
  },
  ".cm-tooltip.cm-tooltip-autocomplete > ul": { minWidth: "228px", maxHeight: "50vh", fontFamily: "var(--font-ui)", fontSize: "var(--text-m)" },
  ".cm-tooltip.cm-tooltip-autocomplete > ul > completion-section": {
    display: "block",
    padding: "var(--space-2) var(--space-5)",
    border: "none",
    fontSize: "var(--text-xs)",
    fontWeight: "600",
    color: "var(--text-3)",
    opacity: "1",
  },
  ".cm-tooltip.cm-tooltip-autocomplete > ul > li": {
    display: "flex",
    alignItems: "center",
    gap: "var(--space-6)",
    height: "var(--control-s)",
    padding: "0 var(--space-5)",
    borderRadius: "var(--radius-s)",
    color: "var(--text-2)",
    cursor: "pointer",
  },
  ".cm-tooltip.cm-tooltip-autocomplete > ul > li[aria-selected]": { backgroundColor: "var(--bg-selected)", color: "var(--text)" },
  ".cm-completionMatchedText": { textDecoration: "none", color: "var(--accent)" },
  ".cm-completionDetail": { marginLeft: "auto", fontFamily: "var(--font-mono)", fontSize: "var(--text-s)", fontStyle: "normal", color: "var(--text-3)" },
```

Check the menu in both themes. In the dark theme the selected row is `--bg-selected` on `--bg-raised`. That is a low contrast, and it is the same pair the note menu uses. Keep it.

### 2.5 `src/components/Editor.tsx`

In the empty-note hint, change `Just start typing, or` to. Status: sketch, it compiles but its look was not checked.

```tsx
Just start typing, press <kbd>/</kbd> for formatting, or
```

### 2.6 `src/editor/slash.test.ts`

The whole file. Status: run, all pass.

```ts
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
```

Done when, in the running app:

1. Typing `/` on an empty line opens the menu with the header and twelve rows.
2. `/he` shows four headings. `/he3` then Enter gives `### ` with the cursor after it.
3. One undo brings back `/he3`.
4. Down twice then Up selects "Bulleted list".
5. `/tab` then Tab inserts the table. Typing `x`, Tab, `y` fills the first two cells.
6. Escape closes the menu and leaves `/ta`. Enter then adds a normal line.
7. Clicking a row applies it and keeps focus in the editor.
8. `text /`, and `/` in a list item, open nothing.
9. `/zz` shows no menu, and Enter adds a normal line.
10. Clicking the title while the menu is open closes it.

All ten were run in headless Chrome against the code above.

Commit: `feat: slash menu for formatting in the editor`

## Verification

Run after each part:

```
pnpm install --frozen-lockfile
pnpm exec tsc --noEmit
pnpm test
pnpm build
```

No Rust file changes, so `cargo` is not needed.

To check the UI, run `pnpm dev` and open `http://localhost:1420`. The app then runs on seeded notes. A headless check with system Chrome works: install `playwright-core` in a temp directory outside the repo and launch with `channel: "chrome"`. Two things to know when scripting it:

- Wait at least 200 ms after typing before pressing Enter or Tab. See the timing fact above.
- Reload the page between scenarios. An inserted table at the top of the note changes what Enter and Tab do in the next scenario.

Remove `node_modules` and `dist` when done if you created them.

## Needs a human in the real app

List these in your report as not verified. Do not claim them.

1. The menu's position and look inside the Tauri webview, in both themes.
2. Typing with a Vietnamese input method (Telex, VNI) after `/`. Keys are skipped while a composition is active, and the filter behaviour with composed text is not known.

## Out of scope

- Icons in the rows, and an "Image file" row.
- Opening the menu in the middle of a line or inside a list item.
- Inkdrop's other completions: emoji from `:name`, and alerts from `> [!`.
- Inkdrop's idle hint that appears on an empty line after two seconds.
- `src/keymap.ts` has a duplicated `row("bold", "editor", "Mod+B")` line. Leave it.

## Report when done

- What each part changed, by file.
- The output of the verification commands.
- Which of the ten "Done when" checks you ran and how, and which you did not.
- The two human checks, marked not verified.
