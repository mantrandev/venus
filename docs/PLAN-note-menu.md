# Venus note menu: copy links, export, print

Implementation brief for an agent. Goal: the note menu (top right `⋯` button and the right-click menu in the note list) gains nine actions that Inkdrop has: copy note link, URI and ID, copy as HTML (two kinds), export as Markdown and HTML, and print.

Nothing here is implemented yet. Build the four parts in order. Each part ends with a commit.

## Read first

- `docs/DESIGN.md`: token rules for CSS.
- `src/components/NoteMenu.tsx`: the menu. `groupsFor` returns the groups of rows.
- `src/commands.ts`: the command registry. `src/keymap.ts`: the key table.
- `src/editor/link.ts`: link detection and the "Open URL" tooltip in the editor.
- `src/components/Preview.tsx`: how Markdown is rendered today.
- `src/api.ts`: `call()` and the in-memory fallback used when the app runs in a plain browser.
- `src-tauri/src/lib.rs`, `src-tauri/capabilities/default.json`: Tauri commands and permissions.

## Rules

1. No comments of any kind in code you write.
2. Smallest change that works. Do not refactor or reformat code this brief does not name.
3. Match the existing style: one-line CSS rules, 2-space TypeScript, double quotes, long lines as in the file you edit.
4. CSS uses tokens from `src/styles/tokens.css`. Raw values are allowed only where this brief gives one.
5. Every new action is a command in `commands` with a `title`, so the palette lists it. Menu rows call the same function.
6. Commit after each part with the message given. Push to `main` on `origin`. No AI attribution in commit messages. Follow the commit identity rule in the user's `CLAUDE.md`.
7. Do not build or install the app into `/Applications`.
8. If a step fails in a way this brief does not cover, stop and report. Do not invent a workaround.

## Result

Menu for a live note, in this order. A trashed note keeps its current two-row menu.

| Group | Row label | Command id | Palette title | Key |
| --- | --- | --- | --- | --- |
| 1 | Move to Notebook… | exists | | |
| 1 | Duplicate | exists | | |
| 1 | Pin to Top / Unpin | exists | | |
| 2 | Copy Note Link | `copy-note-link` | Copy note link | none |
| 2 | Copy Note URI | `copy-note-uri` | Copy note URI | none |
| 2 | Copy Note ID | `copy-note-id` | Copy note ID | none |
| 3 | Move to Trash | exists | | |
| 4 | Export as HTML… | `export-html` | Export as HTML | none |
| 4 | Copy as HTML | `copy-html` | Copy as HTML | none |
| 4 | Copy as Simple HTML | `copy-simple-html` | Copy as simple HTML | none |
| 4 | Export as Markdown… | `export-markdown` | Export as Markdown | none |
| 4 | Copy as Markdown | `copy-markdown` | Copy as Markdown | none |
| 4 | Print… | `print` | Print | `Mod+Alt+P`, global |

"Copy as Markdown" exists today as a menu row only. It moves to group 4 and becomes a command.

Every new command returns `false` when no note is open. They are read-only, so they also work on a trashed note when run from the palette.

## Decisions

These are fixed. Do not revisit them.

1. A note URI is `venus://note/<id>`. A note link is the Markdown `[<title>](venus://note/<id>)`.
2. Note links open inside Venus only. Do not register the `venus://` scheme with the operating system.
3. Every output starts with the note title as a level 1 heading, then the body. An empty title adds no heading.
4. "Copy as HTML" copies a full HTML page with embedded CSS. "Copy as Simple HTML" copies the fragment only, with no CSS.
5. Exported and printed pages always use the light theme.
6. Mermaid diagrams are drawn as SVG in "Export as HTML" and "Print". In the two clipboard actions a diagram stays a code block.
7. Math is written as MathML, so the output needs no KaTeX stylesheet or fonts.
8. There is no "Export as PDF" row. The macOS print dialog saves PDF.
9. The save dialog and the file write happen in Rust. The frontend never sees a file path. Do not add `tauri-plugin-fs` or the JS dialog package.
10. `Mod+Shift+P` is pin and `Mod+P` is split view, so print uses `Mod+Alt+P`.

## Facts checked against this repo

Each of these was run or read in the source. They are traps if you miss them.

Code blocks in this brief carry a status: **run** (executed in this repo: tests passed, `tsc` clean, or `cargo check` clean) or **sketch** (written for this brief, not executed). Treat a sketch as a starting point and fix what the compiler or the tests reject.

| Fact | Consequence |
| --- | --- |
| `react-markdown` rewrites `href="venus://note/x"` to `href=""`. Its default `urlTransform` drops unknown schemes. | Pass a `urlTransform` that keeps note URIs, in the preview and in the export renderer. |
| `renderToStaticMarkup` puts `<link rel="preload" as="image" …>` tags at the start of the output when the note has images. | Strip them with `/^(?:<link rel="preload"[^>]*>)+/`. |
| With `rehypeKatex` option `{ output: "mathml" }` the output is `<span class="katex"><math …>` with no KaTeX HTML. | Use that option in the export renderer only. The preview keeps its current options. |
| A mermaid block renders as `<pre><code class="hljs language-mermaid">`. | Select it with `pre > code.language-mermaid`. |
| Raw HTML in a note is escaped, not passed through. | The rendered HTML is safe to assign to `innerHTML`. |
| Vitest runs in Node. There is no `window` or `document`. `src/editor/link.ts` reads `window` at import. | Code under test lives in modules that touch no DOM at import time. Never import `link.ts` from a test. |
| In Vitest, `import css from "x.css?inline"` gives an empty string. | Functions under test take CSS as an argument. |
| On macOS, Tauri replaces `window.print` with a call to `plugin:webview|print`. `core:default` does not allow it. | Add `"core:webview:allow-print"` to the capability file, or print silently does nothing. |
| Tauri's macOS print sets all page margins to 0. | Margins must come from CSS `@page`. |
| `tauri_plugin_dialog` used from Rust needs `.plugin(tauri_plugin_dialog::init())` but no capability entry. | Only one permission line is added in total, the print one. |
| The right-click menu position is clamped with a fixed height: `window.innerHeight - 190` in `src/components/NoteList.tsx`. | The menu grows to about 401 px. Update the clamp. |
| App CSS resets `* { margin: 0; padding: 0; }`. The `.prev` rules depend on it. | The exported page needs the same reset. |
| Note ids are UUIDs in the app and `n0` to `n5` in the browser fallback. | The id pattern is `[A-Za-z0-9-]+`. |
| `vite build` bundles `react-dom/server` and `?inline` CSS imports for the browser without extra config. | No Vite config change is needed. |

## How the outputs are built

```mermaid
flowchart LR
  N[open note in the store] --> MD[noteMarkdown]
  MD --> CM[Copy as Markdown]
  MD --> EM[Export .md]
  N --> RB[renderBody] --> AR[article: h1 + body]
  AR --> CS[Copy as Simple HTML]
  AR --> PG[page + CSS] --> CH[Copy as HTML]
  AR --> DG[withDiagrams] --> PG2[page + CSS] --> EH[Export .html]
  DG --> PR[print root in the DOM] --> WP[window.print]
```

New files:

| File | Holds | Touches the DOM |
| --- | --- | --- |
| `src/notelink.ts` | `noteUri`, `noteIdFromUri`, `noteLink` | no |
| `src/export.ts` | `urlTransform`, `noteMarkdown`, `fileName`, `renderBody`, `article`, `page` | no |
| `src/noteActions.ts` | the nine actions: clipboard, save, print | yes |
| `src/styles/prose.css` | the Markdown typography rules, moved out of `app.css` | |
| `src/styles/export.css` | reset and page frame for exported HTML | |
| `src/notelink.test.ts`, `src/export.test.ts` | unit tests | |

No new npm package is needed. `react-dom/server` ships with `react-dom`. One new Rust crate: `tauri-plugin-dialog`.

## Part 1: note links

### 1.1 `src/notelink.ts`

Status: run.

```ts
export const noteUri = (id: string) => `venus://note/${id}`;

export const noteIdFromUri = (url: string) => /^venus:\/\/note\/([A-Za-z0-9-]+)/.exec(url)?.[1] ?? null;

export const noteLink = (id: string, title: string) =>
  `[${(title.trim() || "Untitled").replace(/[\\[\]]/g, "\\$&")}](${noteUri(id)})`;
```

`noteIdFromUri` is anchored at the start only, so trailing punctuation after the id is ignored.

### 1.2 `src/export.ts`, first two functions

Create the file now with only these. Part 2 adds the rest. Status: run.

```ts
import { defaultUrlTransform } from "react-markdown";
import { noteIdFromUri } from "./notelink";

export const urlTransform = (url: string) => (noteIdFromUri(url) ? url : defaultUrlTransform(url));

export const noteMarkdown = (title: string, body: string) => (title.trim() ? `# ${title.trim()}\n\n${body}` : body);
```

### 1.3 `src/store.ts`

Add next to `openFromPalette`. Status: sketch.

```ts
export async function openNoteLink(id: string) {
  try {
    await api.getNote(id);
  } catch {
    return false;
  }
  await openFromPalette(id);
  return true;
}
```

A link to a missing note does nothing. A link to a trashed note opens it read-only. Both are intended.

### 1.4 `src/editor/link.ts`

- In `pattern`, change the bare-URL branch from `(https?:\/\/[^\s<>)]+)` to `((?:https?:\/\/|venus:\/\/note\/)[^\s<>)]+)`.
- In `open(url)`, first try `noteIdFromUri(url)`. If it returns an id, call `void openNoteLink(id)` and return. Otherwise keep today's behaviour.
- In the tooltip, the label is `Open note` when `noteIdFromUri(url)` matches and `Open URL` otherwise. The key suffix stays.

### 1.5 `src/components/Preview.tsx`

- Import `urlTransform` from `../export` and pass `urlTransform={urlTransform}` to `<Markdown>`.
- Replace the `a` component. Status: sketch.

```tsx
a: ({ node: _n, href, ...props }) => {
  const id = href ? noteIdFromUri(href) : null;
  if (!id) return <a {...props} href={href} target="_blank" rel="noreferrer" />;
  return (
    <a
      {...props}
      href={href}
      onClick={(e) => {
        e.preventDefault();
        void openNoteLink(id);
      }}
    />
  );
},
```

`preventDefault` is required. Without it the webview tries to navigate to `venus://`.

The preview links `[text](venus://note/id)` and `<venus://note/id>`. A bare `venus://note/id` in running text is not a link in the preview. That is accepted. The editor tooltip handles all three forms.

### 1.6 `src/noteActions.ts`

Create the file with the three copy actions and move `copyMarkdown` here from `NoteMenu.tsx`. Status: sketch.

```ts
import { noteMarkdown } from "./export";
import { noteLink, noteUri } from "./notelink";
import { useStore } from "./store";
import type { Note } from "./types";

const current = () => useStore.getState().note;

function copyText(text: (note: Note) => string) {
  const note = current();
  if (!note) return false;
  return navigator.clipboard.writeText(text(note));
}

export const copyNoteLink = () => copyText((n) => noteLink(n.id, n.title));
export const copyNoteUri = () => copyText((n) => noteUri(n.id));
export const copyNoteId = () => copyText((n) => n.id);
export const copyMarkdown = () => copyText((n) => noteMarkdown(n.title, n.body));
```

The store's `note` already holds unsaved edits, so no `flush()` is needed before any action in this brief.

### 1.7 Commands, menu, clamp

- `src/commands.ts`: add `"copy-note-link"`, `"copy-note-uri"`, `"copy-note-id"`, `"copy-markdown"` with the titles from the Result table. Each is `{ title, run: <action> }`.
- `src/components/NoteMenu.tsx`: delete the local `copyMarkdown`. `groupsFor` returns four groups in the Result order. Group 4 holds only "Copy as Markdown" until parts 2 to 4 add the rest. New rows have no `keys`.
- `src/components/NoteList.tsx`: change `window.innerHeight - 190` to `window.innerHeight - (trashed ? 80 : 410)`. `trashed` is already in scope.

### 1.8 Tests: `src/notelink.test.ts`

Every row below passed against the code in 1.1 and 1.2.

| Call | Expect |
| --- | --- |
| `noteUri("abc")` | `venus://note/abc` |
| `noteIdFromUri("venus://note/3f2a-9c")` | `3f2a-9c` |
| `noteIdFromUri("venus://note/abc.")` | `abc` |
| `noteIdFromUri("venus://note/")` | `null` |
| `noteIdFromUri("https://example.com")` | `null` |
| `noteLink("abc", "Plan")` | `[Plan](venus://note/abc)` |
| `noteLink("abc", "  ")` | `[Untitled](venus://note/abc)` |
| `noteLink("abc", "a [b] \\ c")` | `[a \[b\] \\ c](venus://note/abc)` |

Add to `src/export.test.ts`: `noteMarkdown("T", "b")` is `# T\n\nb`, and `noteMarkdown(" ", "b")` is `b`.

Done when: typing `[x](venus://note/n1)` in a note shows a link in the preview that opens note `n1`; with the cursor on it the editor shows "Open note" and `Ctrl+Shift+O` opens it; the three copy rows put the right text on the clipboard.

Commit: `feat: copy note link, URI and ID, and open note links in the app`

## Part 2: HTML rendering and copy as HTML

### 2.1 Split the typography CSS

Create `src/styles/prose.css`. Move these rules out of `src/styles/app.css` into it, unchanged and in the same order:

- every rule whose selector starts with `.prev`
- `.mermaid` and `.mermaid svg`
- the four `.hljs-…` rules

Leave `.box`, `.codeblock`, `.code-tools`, `.code-lang` and `.mermaid-error` in `app.css`. In `src/main.tsx` add `import "./styles/prose.css";` right after the `app.css` import.

The app must look the same after this move. Check the preview in both themes.

### 2.2 `src/styles/export.css`

This file is only ever imported with `?inline`. It never styles the app.

```css
* { box-sizing: border-box; margin: 0; padding: 0; }
html { background: var(--bg-editor); }
body { max-width: 760px; margin: var(--space-9) auto; font-family: var(--font-ui); line-height: 1.45; -webkit-font-smoothing: antialiased; }
```

`760px` is the one raw value allowed here.

### 2.3 `src/export.ts`, the rest

Add these imports and functions to the file from 1.2. Change the `react-markdown` import to `import Markdown, { defaultUrlTransform } from "react-markdown";`. Status: run.

```ts
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import rehypeHighlight from "rehype-highlight";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";

export function renderBody(markdown: string) {
  return renderToStaticMarkup(
    createElement(
      Markdown,
      { remarkPlugins: [remarkGfm, remarkMath], rehypePlugins: [[rehypeKatex, { output: "mathml" }], rehypeHighlight], urlTransform },
      markdown,
    ),
  ).replace(/^(?:<link rel="preload"[^>]*>)+/, "");
}

const entities: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
const escapeHtml = (s: string) => s.replace(/[&<>"]/g, (c) => entities[c]);

export const article = (title: string, body: string) => (title.trim() ? `<h1>${escapeHtml(title.trim())}</h1>\n` : "") + renderBody(body);

export function page(title: string, content: string, css: string) {
  return [
    "<!doctype html>",
    '<html data-theme="light">',
    "<head>",
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${escapeHtml(title.trim() || "Untitled")}</title>`,
    `<style>${css}</style>`,
    "</head>",
    "<body>",
    `<main class="prev">${content}</main>`,
    "</body>",
    "</html>",
  ].join("\n");
}

export function fileName(title: string, ext: string) {
  const base = title
    .replace(/[\/\\:*?"<>|\u0000-\u001f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^\.+/, "")
    .slice(0, 120)
    .trim();
  return `${base || "Untitled"}.${ext}`;
}
```

### 2.4 Copy actions in `src/noteActions.ts`

Status: sketch.

```ts
import exportCss from "./styles/export.css?inline";
import proseCss from "./styles/prose.css?inline";
import tokensCss from "./styles/tokens.css?inline";

const pageCss = [tokensCss, exportCss, proseCss].join("\n");

function copyRich(html: string) {
  const blob = (type: string) => new Blob([html], { type });
  return navigator.clipboard.write([new ClipboardItem({ "text/html": blob("text/html"), "text/plain": blob("text/plain") })]);
}

export function copyHtml(simple: boolean) {
  const note = current();
  if (!note) return false;
  const content = article(note.title, note.body);
  return copyRich(simple ? content : page(note.title, content, pageCss));
}
```

The CSS order is tokens, then `export.css`, then `prose.css`.

Keep `copyHtml` synchronous up to the `clipboard.write` call. WebKit rejects a clipboard write that happens after an `await`. This is why the clipboard actions do not draw diagrams.

Add commands `"copy-html"` (`run: () => copyHtml(false)`) and `"copy-simple-html"` (`run: () => copyHtml(true)`), and the two menu rows.

### 2.5 Tests: `src/export.test.ts`

Every row and bullet below passed against the code in 2.3.

| Input to `renderBody` | Expect the output to |
| --- | --- |
| `# Head` | equal `<h1>Head</h1>` |
| `- [x] done` | contain `<input type="checkbox" disabled="" checked=""/>` |
| a `ts` code fence with `const x = 1;` | contain `class="hljs language-ts"` and `hljs-keyword` |
| a `mermaid` code fence | contain `language-mermaid`, not contain `<svg` |
| `$a^2$` | contain `<math`, not contain `katex-html` |
| `<script>alert(1)</script>` | contain `&lt;script&gt;`, not contain `<script` |
| `![a](https://example.com/a.png)` | not start with `<link` |
| `[n](venus://note/abc-123)` | contain `href="venus://note/abc-123"` |
| `[b](javascript:alert(1))` | contain `href=""` |
| a GFM table | contain `<table>` |

Also test:

- `article("A & B", "x")` starts with `<h1>A &amp; B</h1>`. `article("", "x")` does not contain `<h1>`.
- `page("T", "<p>x</p>", "p{}")` starts with `<!doctype html>`, contains `<title>T</title>`, `<style>p{}</style>` and `<main class="prev"><p>x</p></main>`.
- `fileName("a/b: c?", "md")` is `a b c.md`. `fileName("", "html")` is `Untitled.html`. `fileName("..hidden", "md")` is `hidden.md`.

Done when: "Copy as Simple HTML" then pasting into a plain text field gives the fragment; "Copy as HTML" gives a full page that renders correctly when saved as a file and opened in a browser.

Commit: `feat: copy a note as HTML`

## Part 3: export to a file

### 3.1 Rust

Status: run. This compiled in this repo with `cargo check`. The dialog itself was not opened.

`src-tauri/Cargo.toml`, under `[dependencies]`:

```toml
tauri-plugin-dialog = "2"
```

`src-tauri/src/lib.rs`:

```rust
use tauri_plugin_dialog::DialogExt;

#[tauri::command]
async fn save_text_file(window: tauri::WebviewWindow, name: String, contents: String) -> Result<bool, String> {
    let picked = window.dialog().file().set_parent(&window).set_file_name(name).blocking_save_file();
    let Some(file) = picked else {
        return Ok(false);
    };
    let path = file.into_path().map_err(|e| e.to_string())?;
    std::fs::write(path, contents).map_err(|e| e.to_string())?;
    Ok(true)
}
```

- Add `.plugin(tauri_plugin_dialog::init())` after the opener plugin line.
- Add `save_text_file` to `generate_handler!`.
- The command returns `false` when the user cancels.
- `Cargo.lock` changes. Commit it.

### 3.2 `src/api.ts`

- `saveTextFile: (name: string, contents: string) => call<boolean>("save_text_file", { name, contents }),`
- In-memory fallback, so export works in a plain browser. Status: sketch.

```ts
save_text_file: ({ name, contents }) => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([contents]));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
  return true;
},
```

### 3.3 Diagrams and export actions in `src/noteActions.ts`

Status: sketch. It follows `src/components/Mermaid.tsx`, including the cleanup of the `d<id>` node on failure.

```ts
async function withDiagrams(html: string) {
  const box = document.createElement("div");
  box.innerHTML = html;
  const blocks = [...box.querySelectorAll("pre > code.language-mermaid")];
  if (!blocks.length) return html;
  const { default: mermaid } = await import("mermaid");
  mermaid.initialize({ startOnLoad: false, securityLevel: "strict", theme: "default", fontFamily: "inherit" });
  for (const [i, code] of blocks.entries()) {
    const id = `exportmmd${i}`;
    try {
      const { svg } = await mermaid.render(id, code.textContent ?? "");
      const figure = document.createElement("div");
      figure.className = "mermaid";
      figure.innerHTML = svg;
      code.parentElement!.replaceWith(figure);
    } catch {
      document.getElementById(`d${id}`)?.remove();
    }
  }
  return box.innerHTML;
}

export function exportMarkdown() {
  const note = current();
  if (!note) return false;
  return api.saveTextFile(fileName(note.title, "md"), noteMarkdown(note.title, note.body));
}

export async function exportHtml() {
  const note = current();
  if (!note) return false;
  const content = await withDiagrams(article(note.title, note.body));
  return api.saveTextFile(fileName(note.title, "html"), page(note.title, content, pageCss));
}
```

A diagram that fails to render stays a code block. Do not surface an error.

Add commands `"export-markdown"` and `"export-html"` and the two menu rows.

Done when: in the browser fallback both rows download a file with the right name and content; `cd src-tauri && cargo check` passes.

Commit: `feat: export a note as Markdown or HTML`

## Part 4: print

### 4.1 Capability

`src-tauri/capabilities/default.json`: add `"core:webview:allow-print"` to `permissions`.

### 4.2 CSS

Append to `src/styles/app.css`. Status: sketch.

```css
.print-root { display: none; }
@media print {
  @page { margin: 18mm 16mm; }
  html, body, #root { height: auto; }
  body { overflow: visible; background: none; }
  #root { display: none; }
  .prev.print-root { display: block; overflow: visible; padding: 0; }
  .prev.print-root pre { white-space: pre-wrap; overflow: visible; }
}
```

The page margin is a raw value because no token covers print units. The selector `.prev.print-root` is needed to win over `.prev` in `prose.css`, which loads later.

### 4.3 Action in `src/noteActions.ts`

Status: sketch.

```ts
export async function printNote() {
  const note = current();
  if (!note) return false;
  document.querySelector(".print-root")?.remove();
  const root = document.createElement("div");
  root.className = "prev print-root";
  root.dataset.theme = "light";
  root.innerHTML = await withDiagrams(article(note.title, note.body));
  document.body.append(root);
  await Promise.all([...root.querySelectorAll("img")].map((img) => img.decode().catch(() => undefined)));
  window.print();
}
```

- `data-theme="light"` on the root gives its subtree the light tokens, whatever the app theme is. Do not switch the app theme.
- The root stays in the DOM, hidden, until the next print replaces it. Do not rely on the `afterprint` event: the native macOS print path does not fire it.
- The print root is built from the note, so printing works in edit mode, where the preview is not mounted.

### 4.4 Command, key, menu

- `src/commands.ts`: `print: { title: "Print", run: printNote }`.
- `src/keymap.ts`: `row("print", "global", "Mod+Alt+P")`, next to the other note actions.
- Menu row "Print…" with `keys: keyFor("print")`.
- `src/keymap.test.ts` already fails on a key conflict. It must still pass.

Done when: in a browser, print preview shows only the title and the rendered note, light, with margins, across several pages for a long note, from edit, split and preview modes and from the dark theme.

Commit: `feat: print a note`

## Verification

Run after every part:

```
pnpm install --frozen-lockfile
pnpm exec tsc --noEmit
pnpm test
pnpm build
(cd crates/venus-core && cargo test)
(cd src-tauri && cargo check)
```

`pnpm build` matters here: it proves `react-dom/server` and the `?inline` CSS imports bundle for the browser.

To check the UI, run `pnpm dev` and open `http://localhost:1420`. The app then runs on the in-memory fallback with seeded notes `n0` to `n5`. A headless check with system Chrome works: install `playwright-core` in a temp directory outside the repo, launch with `channel: "chrome"`, and grant `clipboard-read` and `clipboard-write` to read the clipboard back.

Remove `node_modules`, `dist` and `src-tauri/target` when done if you created them.

## Needs a human in the real app

These cannot be confirmed without the built app and a person. List them in your report as not verified. Do not claim them.

1. Print on macOS: the dialog opens, the page has margins, a long note spans pages. If `@page` margins are ignored in the real app, report it and stop.
2. The save dialog opens as a sheet on the window, and the file lands where chosen.
3. The clipboard actions work inside the Tauri webview.
4. Clicking a note link in the preview does not navigate the webview away.

## Out of scope

- Revision History, Open in Separate Window, Share on Web.
- Registering `venus://` with the operating system.
- A separate "Export as PDF" row.
- Any change to the trashed-note menu.
- `src/keymap.ts` has a duplicated `row("bold", "editor", "Mod+B")` line. Leave it.

## Report when done

- What each part changed, by file.
- The output of the verification commands.
- Which "Done when" checks you ran and how, and which you did not.
- The four human checks, marked not verified.
