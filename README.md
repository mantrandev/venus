# Venus

Local-first Markdown notes for desktop. Notes live in one SQLite file on your machine. No account, no cloud.

Built with Tauri 2, React 19, TypeScript and CodeMirror 6. The data layer is a plain Rust crate.

## What it does

- Three panes: sidebar, note list, editor.
- Nested notebooks with note counts and icons. Right-click a notebook to add a sub notebook, rename, change icon, move or delete it.
- Notes with a title, Markdown body, tags, pin and status (`active`, `on hold`, `completed`, `dropped`).
- Full-text search as you type. Prefix match, diacritics ignored.
- Edit, split and preview modes. Preview renders GFM tables, task lists, code highlight and KaTeX math.
- 35 built-in note templates with a live preview (⌘T). Save any of them as your own and change it. `{{ 'now' | date: '%Y-%m-%d' }}` in a template becomes today's date.
- Command palette for notes and commands (⌘K).
- A keyboard shortcut for every action.
- Light and dark theme. Follows the system until you pick one.
- Drag a note or notebook into another app to drop its URI (`venus://note/<id>`, `venus://notebook/<id>`). The links open inside Venus only.
- Trash with restore and delete forever.

Edits save on their own, 0.4 seconds after you stop typing, and when you switch notes or close the window.

## Keys

Ctrl on Windows and Linux.

| Keys | Action |
| --- | --- |
| ⌘ K | Command palette |
| ⌘ N | New note |
| ⌘ T | Choose a template |
| ⇧ ⌘ N | New notebook |
| ⇧ ⌘ F | Search |
| ⌘ E | Toggle preview |
| ⌘ P | Toggle split |
| ⌘ / | Toggle sidebar |
| ⇧ ⌘ D | Distraction-free |
| ⇧ ⌘ P | Pin note |
| ⌥ ⌘ T | Switch theme |
| ⌘ = / ⌘ - | Font size |

The full list is in `src/keymap.ts` and `docs/PLAN-hotkeys.md`.

## Run

Needs Rust, Node and pnpm.

```bash
pnpm install
pnpm tauri dev                                   # run the app
pnpm tauri build                                 # build the app bundle
pnpm test                                        # UI tests
cargo test --manifest-path crates/venus-core/Cargo.toml   # data layer tests
```

## How it fits together

```
src/ (React UI)  --invoke-->  src-tauri/ (thin Tauri commands)  -->  crates/venus-core  -->  venus.db (SQLite)
```

```
src/                 React UI; every backend call goes through api.ts
  components/        sidebar, note list, editor, preview, command palette
  editor/            Markdown editing commands
  keymap.ts          all shortcuts, scoped to global, sidebar, list or editor
src-tauri/           opens the database in the app data dir, one command per core function
crates/venus-core/   notebooks, notes, tags, search; SQLite with FTS5, no Tauri dependency
docs/                plan, hotkeys plan, design system and mock
```

The core has no Tauri dependency, so another UI can reuse it.
