# Venus hotkeys plan

Goal: every action in Venus has a hotkey, and the defaults match Inkdrop 6.3.1 on macOS wherever Venus has the same action. Source: the keymap read from Inkdrop's `app.asar`.

Nothing here is implemented yet.

## Decisions

1. Inkdrop's binding wins over Venus's current one when they clash.
2. Keys are scoped. The same key can do different things in the list, the editor and the search field.
3. A hotkey is only planned for a feature Venus has or gains in this plan. Features left out are listed under "Not in this plan".
4. `Mod` is Cmd on macOS and Ctrl elsewhere. `Ctrl` is the physical Control key. Rows marked "mac / other" differ per platform, as in Inkdrop.

## Changes to current Venus keys

| Key | Today | After |
| --- | --- | --- |
| Mod+F | Focus note search | Find in editor. Note search moves to Mod+Shift+F and `/` |
| Mod+E | Cycle edit, split, preview | Toggle preview |
| Mod+P | Command palette | Toggle side by side. Palette stays on Mod+K |
| Mod+1, Mod+2, Mod+3 | Focus sidebar, list, editor | Heading 1, 2, 3 in the editor. Focus moves to the keys in "Navigation" |
| Mod+Shift+L | Switch theme | Bulleted list. Theme moves to Mod+Alt+T |
| Mod+Alt+0..4 | Set status | Cmd+Ctrl+1..5 on macOS, Shift+Alt+1..5 elsewhere |
| Mod+Backspace | Trash note from anywhere | Trash note only when the list has focus. In the editor it deletes to line start |

The last row fixes a real hazard: today Cmd+Backspace while typing trashes the note.

## How a key is resolved

```mermaid
flowchart LR
  K[keydown] --> P{Palette open?}
  P -- yes --> PS[palette scope]
  P -- no --> F{Where is focus?}
  F -- editor body --> E[editor scope, then table scope if in a table]
  F -- list --> L[list scope]
  F -- sidebar --> S[sidebar scope]
  F -- search or find field --> Q[field scope]
  E & L & S & Q --> G[global scope if no match]
```

- Scopes: `global`, `sidebar`, `list`, `search`, `title`, `tags`, `editor`, `table`, `find`, `preview`, `palette`.
- The most specific scope that binds the key runs. Otherwise the key falls through to `global`.
- Editor and table keys run inside CodeMirror at high precedence. The window listener ignores a key that the focused scope owns.
- One table in `src/keymap.ts` holds every binding: command id, scope, mac keys, other keys. `src/commands.ts` holds what each command does.
- The palette lists every command with its key for the current platform.

## Keymap

### Application and window

| Command | Scope | mac / other |
| --- | --- | --- |
| Command palette | global | Mod+K |
| Palette: commands, notebooks or tags only | palette | type the prefix `>`, `@` or `#` |
| New note | global | Mod+N |
| Save now | global | Mod+S |
| Toggle full screen | global | Cmd+Ctrl+F / F11 |
| Increase font size | global | Mod+= and Mod++ |
| Decrease font size | global | Mod+- |
| Switch theme | global | Mod+Alt+T |
| Close window | global | Mod+W |
| Quit, hide, minimize | global | macOS menu defaults |

### View

| Command | Scope | mac / other |
| --- | --- | --- |
| Toggle preview | global | Mod+E |
| Toggle side by side | global | Mod+P |
| Toggle sidebar | global | Mod+/ |
| Toggle distraction free | global | Mod+Shift+D |
| Sort by updated, created, title, each ascending or descending | palette | no default key, as in Inkdrop |

### Navigation

| Command | Scope | mac / other |
| --- | --- | --- |
| Back | global | Cmd+Left / Alt+Left |
| Forward | global | Cmd+Right / Alt+Right |
| Next note | global | Cmd+Shift+] / Ctrl+Tab |
| Previous note | global | Cmd+Shift+[ / Ctrl+Shift+Tab |
| Next sidebar item | global | Mod+Shift+J |
| Previous sidebar item | global | Mod+Shift+K |
| Focus note list | global | Cmd+Ctrl+L / Ctrl+Alt+L |
| Focus editor | global, list, search | Mod+Enter |
| Search notes | global | Mod+Shift+F |
| Focus sidebar | list | Shift+Tab |

Back and Forward are scoped out of the editor body and text fields, where Cmd+Left and Cmd+Right move the cursor to the line edge.

### Sidebar

| Command | Scope | Key |
| --- | --- | --- |
| Next, previous item | sidebar | Down, Up |
| Expand, collapse notebook | sidebar | Right, Left |
| Show the item's notes and focus list | sidebar | Enter or Tab |
| Rename notebook | sidebar | F2 |
| New notebook | sidebar | Mod+Shift+N |
| Delete notebook | sidebar | Mod+Backspace |

Inkdrop's keymap shows no plain-key sidebar bindings in the part read, so these rows are Venus's own.

### Note list

| Command | Scope | Key |
| --- | --- | --- |
| Next, previous note | list | Down, Up |
| First, last note | list | Home, End |
| Open in editor | list | Enter or Mod+Enter |
| Focus search field | list | / |
| Duplicate note | list | Mod+D |
| Move note to trash | list | Mod+Backspace |
| Move to notebook | global | Cmd+Ctrl+M / Ctrl+Alt+M |
| Pin or unpin | global | Mod+Shift+P |
| Restore, delete forever (in Trash) | list | R, Shift+Backspace |
| Leave search field to list | search | Down or Escape |

### Note status

| Command | Scope | mac / other |
| --- | --- | --- |
| None | global | Cmd+Ctrl+1 / Shift+Alt+1 |
| Active | global | Cmd+Ctrl+2 / Shift+Alt+2 |
| On Hold | global | Cmd+Ctrl+3 / Shift+Alt+3 |
| Completed | global | Cmd+Ctrl+4 / Shift+Alt+4 |
| Dropped | global | Cmd+Ctrl+5 / Shift+Alt+5 |

### Title and tags

| Command | Scope | Key |
| --- | --- | --- |
| Title to editor body | title | Enter or Down |
| Editor body to title | editor | Up on the first line |
| Add tag | tags | Enter or `,` |
| Remove last tag | tags | Backspace on empty input |
| Leave tag input | tags | Escape |

### Editor: Markdown formatting

| Command | Key |
| --- | --- |
| Bold | Mod+B |
| Italic | Mod+I |
| Strikethrough | Mod+U |
| Inline code | backtick with a selection |
| Heading 1 to 4 | Mod+1 to Mod+4 |
| Bulleted list | Mod+Shift+L |
| Numbered list | Mod+Shift+O |
| Task list | Mod+Shift+T |
| Blockquote | Mod+' |
| Code block | Mod+Shift+C |
| Horizontal rule | Mod+Shift+H |
| Insert link | Mod+Alt+K |
| Paste as plain text | Mod+Shift+Alt+V |
| Paste URL over a selection makes a link | automatic |

### Editor: lines and editing

| Command | mac / other |
| --- | --- |
| New line that continues the list or quote | Enter |
| Plain new line | Shift+Enter |
| Insert blank line below | Mod+Enter |
| Insert line above | Mod+Shift+Enter |
| Indent, unindent | Tab, Shift+Tab, Mod+], Mod+[ |
| Move line up, down | Alt+Up, Alt+Down |
| Copy line up, down | Shift+Alt+Up, Shift+Alt+Down |
| Delete line | Mod+D |
| Select line | Mod+L |
| Join lines | Ctrl+J / Ctrl+Shift+J |
| Jump to line | Ctrl+G |
| Center cursor line | Ctrl+L |
| Open link under cursor | Shift+Ctrl+O / Ctrl+Alt+O |
| Sort lines | Ctrl+F5 / Ctrl+F9 |
| Reverse sort lines | Shift+Ctrl+F5 / Shift+Ctrl+F9 |
| Undo, redo | Mod+Z, Mod+Shift+Z, Mod+Y |
| Undo, redo selection | Mod+Alt+U, Shift+Mod+U |
| Cursor movement, selection and deletion by char, word, line, document | CodeMirror defaults, which match Inkdrop's |

Mod+Enter inside the editor inserts a blank line. Outside the editor it focuses the editor. This is Inkdrop's behaviour.

### Editor: find and replace

| Command | Scope | mac / other |
| --- | --- | --- |
| Find | editor | Mod+F |
| Replace | editor | Mod+Alt+F |
| Find next, previous | editor, find | Mod+G, Mod+Shift+G |
| Find word under cursor, previous | editor | Mod+F3, Shift+Mod+F3 |
| Previous match | find | Shift+Enter |
| Replace all | find | Mod+Enter |
| Toggle regex | find | Cmd+Alt+R / Alt+R |
| Toggle case sensitive | find | Cmd+Alt+C / Alt+C |
| Close find | find | Escape |

### Editor: tables

Active when the cursor is inside a Markdown table.

| Command | mac / other |
| --- | --- |
| Next cell, previous cell | Tab, Shift+Tab |
| Next row | Enter |
| Insert row | Alt+Enter |
| Leave table | Mod+Enter |
| Move by cell | Mod+Left, Right, Up, Down |
| Align left, right, center, none | Mod+Alt+Left, Right, Up, Down |
| Move row up, down | Mod+Alt+Shift+Up, Down |
| Move column left, right | Mod+Alt+Shift+Left, Right |
| Delete column | Mod+Alt+Backspace |

### Preview and palette

| Command | Scope | Key |
| --- | --- | --- |
| Copy selection | preview | Mod+C |
| Toggle task under cursor | preview | Space or Enter on a focused checkbox |
| Next, previous result | palette | Down, Up, Ctrl+N, Ctrl+P |
| Run | palette | Enter |
| Close | palette | Escape |

## Features this plan adds

Hotkeys need these actions to exist first.

| Feature | Where | Note |
| --- | --- | --- |
| Scoped keymap resolver | `src/keymap.ts`, `src/commands.ts` | Replaces the flat list |
| Navigation history, next and previous note | store | In memory, per window |
| Hide sidebar, distraction free | store, CSS | Persisted in settings |
| Toggle preview and side by side as two commands | store | Replaces the cycle |
| Sort direction | core `NoteFilter.sortDir`, UI menu | Only backend change in this plan |
| Duplicate note, move to notebook | store, small picker reusing the palette | No backend change: built from `create_note` and `update_note` |
| Markdown formatting commands | `src/editor/markdown-commands.ts` | Toggle behaviour: applying twice removes it |
| List continuation on Enter | CodeMirror `markdownKeymap` | Already shipped with `@codemirror/lang-markdown` |
| Find and replace | `@codemirror/search`, restyled to the Venus tokens | New dependency |
| Line commands | `@codemirror/commands` | Sort and join are small custom commands |
| Table editing | `src/editor/table.ts` | Largest item |
| Font size | setting `fontSize`, CSS variable | |
| Palette sources | CommandPalette | `>` commands, `@` notebooks, `#` tags |
| Keyboard focus in sidebar and list | Sidebar, NoteList | Roving focus, visible ring |

## Not in this plan

Inkdrop binds keys for these, but Venus does not have the feature: templates, AI edit and suggestions, separate note windows, a second app window, note links and URIs, sharing, images, plugins, developer tools, user-editable keymap file.

## Milestones

1. Resolver and re-key: scoped keymap, new defaults, palette shows keys, the Mod+Backspace fix. Verify: unit tests for the resolver, and a test that fails when two commands share a key in one scope.
2. Navigation and view: history, next and previous note, sidebar and list keyboard focus, hide sidebar, distraction free, preview toggles, sort direction, duplicate, move to notebook, font size.
3. Editor formatting and lines: all rows in "Markdown formatting" and "lines and editing". Verify: unit tests per command on a CodeMirror state, covering toggle off.
4. Find and replace.
5. Tables.

Each milestone ends with `pnpm build`, `cargo test` in `crates/venus-core`, and a pass through its keys in the real app.

## Tests

Adds `vitest` as a dev dependency. The first plan had no frontend tests; a keymap this size needs the conflict check to stay correct.

## Open points

1. Sidebar, list and Trash plain keys are Venus's own choices, because that part of Inkdrop's keymap was not recovered.
2. Mod+Shift+N creates a notebook here. In Inkdrop it opens a note in a new window, which Venus does not have.
3. Tables are about a third of the work. They can ship after the rest.
