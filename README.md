# Venus

Local-first Markdown notes for desktop. Your notes live in one SQLite file on your machine. No account, no cloud.

![Venus: sidebar, note list and editor](docs/images/main.png)

**[Read the user guide](docs/GUIDE.md)** for every feature and shortcut.

## Why I built it

I made Venus to avoid brain rot. It is easy to finish a task today without understanding it. So I keep one rule: every task goes through a note, and I have to understand it before I call it done.

Venus is where I write those notes. It opens fast, stays out of the way and keeps everything on my machine.

## What it does

- **Organize.** Nested notebooks with icons, tags, pins, and a status: active, on hold, completed or dropped.
- **Find.** Full-text search as you type, accents ignored. A command palette for notes, notebooks, tags and commands.
- **Write.** Markdown with a `/` menu, table editing, pasted images, and paste from web pages.
- **Preview.** Tables, task lists, colored code, math and Mermaid diagrams, next to the text or on their own.
- **Start fast.** 35 built-in templates with a live preview, plus your own.
- **Connect.** Links between notes and notebooks.
- **Share.** Export to HTML and Markdown, or print to PDF.
- **Stay on the keyboard.** Shortcuts for everyday actions, and the palette for the rest.
- **Light and dark.** Follows the system until you pick one.

Venus saves on its own as you type. Deleted notes wait in the Trash until you empty it.

## Install

There is no ready-made download yet, so build it once. You need [Rust](https://rustup.rs) 1.88 or newer, [Node](https://nodejs.org) 22.12 or newer, [pnpm](https://pnpm.io), and the [Tauri prerequisites](https://tauri.app/start/prerequisites/) for your system.

```bash
git clone https://github.com/mantrandev/venus.git
cd venus
pnpm install
pnpm tauri build
```

The app is in `src-tauri/target/release/bundle/`. On macOS, copy `macos/Venus.app` to your Applications folder.

To update, quit Venus, run `git pull`, build again and replace the app. Your notes are stored outside the app and stay where they are. [Back them up](docs/GUIDE.md#your-data-and-backups) first.

## First steps

1. `⌘N` makes a note. Type a title, press `↵` for tags, then `⇥` for the text.
2. `/` on an empty line shows what you can insert.
3. `⌘T` in an empty note offers templates.
4. `⌘E` switches between writing and reading.
5. `⌘K` finds any note or command.

## Keys

On Windows and Linux, use Ctrl for `⌘` and Alt for `⌥`.

| Keys | Action |
| --- | --- |
| `⌘K` | Command palette |
| `⌘N` | New note |
| `⌘T` | Choose a template |
| `⇧⌘F` | Search |
| `⌘E` | Preview |
| `⌘P` | Text and preview side by side |
| `⌘/` | Show or hide the sidebar |
| `⇧⌘D` | Distraction-free |
| `⇧⌘P` | Pin the note |
| `⌘J` | Note actions |
| `⌘B` `⌘I` `⌘U` | Bold, italic, strikethrough |
| `⌥⌘T` | Light or dark |

See [all shortcuts](docs/GUIDE.md#all-shortcuts).

## Development

Built with Tauri 2, React 19, TypeScript and CodeMirror 6. The data layer is a plain Rust crate.

```bash
pnpm tauri dev                                            # run the app
pnpm dev                                                  # UI only, in a browser, with sample notes
pnpm test                                                 # UI tests
cargo test --manifest-path crates/venus-core/Cargo.toml   # data layer tests
```

```
src/ (React UI)  --invoke-->  src-tauri/ (thin Tauri commands)  -->  crates/venus-core  -->  venus.db (SQLite)
```

```
src/                 React UI; every backend call goes through api.ts
  components/        sidebar, note list, editor, preview, command palette, template picker
  editor/            Markdown editing commands
  templates/         built-in templates, one Markdown file each
  keymap.ts          all shortcuts and where they apply
src-tauri/           opens the database in the app data folder, one command per core function
crates/venus-core/   notebooks, notes, tags, files, search; SQLite with FTS5, no Tauri dependency
docs/                user guide, design system, plans
```

The core has no Tauri dependency, so another UI can reuse it.

To add a built-in template, put a Markdown file in `src/templates/<Category>/`. The file name is the template's name. `src/templates.test.ts` checks it.

## License

[Apache License 2.0](LICENSE). Copyright 2026 mantrandev.
