# Venus v1 plan

Venus is a local-first Markdown note app for desktop. Stack: Tauri 2, React 19, TypeScript, CodeMirror 6, SQLite.

The visual source of truth is `docs/design/venus-mock.html`. Copy its tokens, sizes and spacing exactly.

## Architecture

```
src/ (React UI)  --invoke-->  src-tauri/ (thin Tauri commands)  -->  crates/venus-core (Rust lib)  -->  venus.db (SQLite)
```

- `crates/venus-core`: all data logic. No Tauri dependency. Unit tested.
- `src-tauri`: opens the database in the app data dir, exposes one command per core function.
- `src`: UI only. All backend calls go through `src/api.ts`.

The core stays a separate crate so another UI can reuse it later.

## Features in v1

1. Three panes: sidebar, note list, editor.
2. Notebooks, nested one level or more, with note counts.
3. Notes with title, Markdown body, tags, pin, status.
4. Status: `none`, `active`, `on_hold`, `completed`, `dropped`.
5. Full-text search as you type (SQLite FTS5, prefix match, diacritics ignored).
6. Editor modes: edit, split, preview. Preview has GFM tables, task lists, code highlight, KaTeX math.
7. Command palette for notes and commands.
8. Keyboard shortcuts for every action.
9. Light and dark theme. Follows the system until the user picks one.
10. Trash: soft delete, restore, delete forever.
11. Autosave: 400 ms after the last keystroke, and on note switch and window close.

Out of scope: sync, accounts, plugins, images and attachments, export, mobile.

## Data model

```sql
notebooks(id TEXT PK, name TEXT, parent_id TEXT NULL, position INTEGER, created_at INTEGER, updated_at INTEGER)
notes(id TEXT PK, notebook_id TEXT NULL, title TEXT, body TEXT, status TEXT, pinned INTEGER,
      created_at INTEGER, updated_at INTEGER, deleted_at INTEGER NULL)
tags(id INTEGER PK, name TEXT UNIQUE)
note_tags(note_id TEXT, tag_id INTEGER, PRIMARY KEY(note_id, tag_id))
settings(key TEXT PK, value TEXT)
notes_fts: FTS5(title, body), external content on notes, tokenize 'unicode61 remove_diacritics 2', kept in sync by triggers
```

- Ids are UUID v4 strings. Times are Unix milliseconds.
- WAL mode, foreign keys on. Migrations run at open, tracked by `PRAGMA user_version`.
- A note with `notebook_id NULL` belongs to no notebook. Deleting a notebook moves its notes and child notebooks' notes to trash and removes the notebooks.
- Unused tags are deleted when the last note drops them.

## Command contract

Command names are snake_case. Argument and field names are camelCase on the wire (`#[serde(rename_all = "camelCase")]`). Errors return a string.

```ts
type Status = "none" | "active" | "on_hold" | "completed" | "dropped";

interface Notebook { id: string; name: string; parentId: string | null; position: number; noteCount: number }
interface NoteSummary { id: string; notebookId: string | null; title: string; snippet: string; status: Status;
                        pinned: boolean; tags: string[]; updatedAt: number; deletedAt: number | null }
interface Note extends NoteSummary { body: string; createdAt: number }
interface NoteFilter { notebookId?: string; status?: Status; tag?: string; pinned?: boolean;
                       trashed?: boolean; query?: string; sort?: "updated" | "created" | "title" | "manual" }
interface NotePatch { title?: string; body?: string; status?: Status; pinned?: boolean;
                      notebookId?: string | null; tags?: string[] }
interface TagCount { name: string; count: number }
interface Counts { all: number; pinned: number; trash: number; byStatus: Record<Status, number> }

list_notebooks(): Notebook[]
create_notebook(name: string, parentId?: string): Notebook
rename_notebook(id: string, name: string): Notebook
delete_notebook(id: string): void
list_notes(filter: NoteFilter): NoteSummary[]
get_note(id: string): Note
create_note(notebookId?: string): Note
update_note(id: string, patch: NotePatch): Note
trash_note(id: string): void
restore_note(id: string): void
delete_note_forever(id: string): void
list_tags(): TagCount[]
get_counts(): Counts
get_setting(key: string): string | null
set_setting(key: string, value: string): void
```

Rules:

- `list_notes` excludes trashed notes unless `trashed` is true, then it returns only trashed notes.
- `notebookId` filter includes notes in descendant notebooks.
- `query` matches every word as a prefix. With a query, results rank by `bm25` with title weighted over body. Without one, pinned notes come first, then the chosen sort, newest first.
- `snippet` is the first 160 characters of the body with Markdown markers stripped.
- `update_note` bumps `updated_at` only when title, body, status, tags or notebook changed.
- A new note has title `""`, body `""`, status `none`.
- First launch seeds one notebook `Inbox` and one welcome note.

## UI

| Area | Behaviour |
| --- | --- |
| Sidebar | All Notes, Pinned, notebooks tree, status filters, tags, Trash. Footer: theme toggle. Inline create and rename for notebooks. |
| Note list | Search field, new note button, count, sort menu. Virtualized rows. Arrow keys move selection. |
| Editor | Breadcrumb, status menu, mode switch, pin. Title input, tag chips with inline add, CodeMirror body, preview. |
| Status bar | Cursor position, word count, saved state. |
| Palette | Fuzzy match over note titles and commands. Arrow keys, Enter, Escape. |

The title bar is hidden (`titleBarStyle: Overlay` on macOS). The top 44 px strip of each pane drags the window.

Shortcuts (`Mod` is Cmd on macOS, Ctrl elsewhere):

| Keys | Action |
| --- | --- |
| Mod+N | New note |
| Mod+K, Mod+P | Command palette |
| Mod+F | Focus search |
| Mod+E | Cycle edit, split, preview |
| Mod+Shift+L | Switch theme |
| Mod+Shift+P | Pin or unpin |
| Mod+Backspace | Move note to trash |
| Mod+1, Mod+2, Mod+3 | Focus sidebar, list, editor |
| Mod+Alt+1..4 | Set status active, on hold, completed, dropped |
| Mod+Alt+0 | Clear status |

## Frontend structure

```
src/api.ts            typed wrappers over invoke; in-memory fallback when not running inside Tauri
src/types.ts          contract types
src/store.ts          zustand store: filter, notes, selection, open note, theme, view mode
src/styles/           tokens.css (from the mock), app.css
src/components/       Sidebar, NoteList, Editor, MarkdownEditor, Preview, StatusMenu, TagInput, CommandPalette, StatusBar
src/commands.ts       command registry shared by shortcuts and palette
```

Libraries: `zustand`, `@tanstack/react-virtual`, `@uiw/react-codemirror` or raw CodeMirror 6 with `@codemirror/lang-markdown` and `@codemirror/language-data`, `react-markdown`, `remark-gfm`, `remark-math`, `rehype-katex`, `rehype-highlight`. Plain CSS, no Tailwind.

The in-memory fallback in `api.ts` implements the same contract with seeded notes. It lets the UI run in a plain browser with `pnpm dev`.

## Performance budget

- Typing never waits on the backend. Saves are debounced and async.
- List renders only visible rows.
- Search requests are debounced 80 ms. A stale response never overwrites a newer one.
- Preview render is deferred (`useDeferredValue`) so typing stays smooth in split mode.
- No animation longer than 200 ms.

## Verification

- `cargo test -p venus-core` passes: CRUD, filters, search with diacritics, trash, tag cleanup, notebook delete.
- `pnpm build` passes with no TypeScript errors.
- `cargo check` passes in `src-tauri`.
- The UI in a browser matches the mock in both themes.
- `pnpm tauri build --debug` produces an app that creates, edits, searches and reopens notes.
