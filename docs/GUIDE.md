# Venus user guide

Keys are written for macOS. On Windows and Linux, `⌘` is Ctrl and `⌥` is Alt, except where the [key tables](#all-shortcuts) say otherwise.

| Symbol | Key |
| --- | --- |
| `⌘` | Command |
| `⌥` | Option |
| `⇧` | Shift |
| `⌃` | Control |
| `⌫` | Backspace |
| `↵` | Enter |
| `⇥` | Tab |

**Contents**

- [First five minutes](#first-five-minutes)
- [The window](#the-window)
- [Notes](#notes)
- [Notebooks](#notebooks)
- [Tags and status](#tags-and-status)
- [Finding things](#finding-things)
- [Writing](#writing)
- [Tables](#tables)
- [Images](#images)
- [Links between notes](#links-between-notes)
- [Templates](#templates)
- [Export, copy and print](#export-copy-and-print)
- [Trash](#trash)
- [Your data and backups](#your-data-and-backups)
- [Good to know](#good-to-know)
- [All shortcuts](#all-shortcuts)

## First five minutes

1. Press `⌘N`. A new note opens with the cursor in the title.
2. Type a title and press `↵`. You can now add a tag. Press `⇥` to go to the body.
3. Write. Type `/` on an empty line to pick a heading, list, table or code block.
4. Press `⌘E` to read the result, and again to go back.
5. Press `⌘K` and type part of a title to jump to any note.

There is no save button. Venus saves 0.4 seconds after you stop typing, and when you switch notes. `⌘S` saves at once. If a save fails, "Not saved" appears at the top of the editor.

## The window

![Sidebar, note list and editor](images/main.png)

| Pane | What it holds |
| --- | --- |
| Sidebar | All Notes, Pinned, Templates, notebooks, status, tags, Trash, and the theme button |
| Note list | The notes of whatever you picked in the sidebar, with search and sorting |
| Editor | Title, notebook, status, tags and text |

The editor has three views:

- **Edit** shows Markdown only.
- **Side by side** (`⌘P`) shows Markdown and the result.
- **Preview** (`⌘E`) shows the result only. You can still tick task boxes here.

To make room, hide the sidebar with `⌘/`, or hide everything but the editor with `⇧⌘D`. Change the text size with `⌘=` and `⌘-`. Switch between light and dark with `⌥⌘T`. Until you do, Venus follows the system.

## Notes

| To do this | Do this |
| --- | --- |
| Create a note | `⌘N`. It goes into the notebook you are looking at |
| Pin it to the top | `⇧⌘P`, or `P` in the list |
| Move it to another notebook | `⌃⌘M`, or `M` in the list, or click the notebook name under the title |
| Duplicate it | `⌘D` in the list |
| Delete it | `⌘⌫` in the list. It goes to the Trash |
| See every action | `⌘J`, or right-click the note in the list |
| Go back to the note you had open before | `⌘←` while the cursor is not in text |

**Sorting.** The button next to the search box sorts by date updated, date created, title or your own order. Drag a note up or down to set your own order. Pinned notes always come first.

**Several notes at once.** Click one note, then `⇧`-click another to select everything in between. `⌘`-click adds or removes one note. In the list, `⇧↓` and `⇧↑` do the same by keyboard. You can move the selected notes to the Trash together, or restore or delete them together when you are in the Trash.

## Notebooks

Click `+` next to **Notebooks** in the sidebar to make one. Press `⇥` while typing the name to pick an icon.

Right-click a notebook to add one inside it, rename it, change its icon, move it or delete it. You can also:

- double-click it to rename it
- click its icon to change the icon
- drag it between two others to reorder, or onto another to put it inside

A notebook also shows the notes of the notebooks inside it.

Deleting a notebook also deletes the notebooks inside it and moves all their notes to the Trash. There is no question first. Restore one of those notes and its notebook comes back with it.

## Tags and status

**Tags.** Click **+ tag** under the title. Type a name and press `↵` or `,`. Tags you already use are suggested as you type. `⌫` in the empty field removes the last tag. Click a tag in the sidebar to see its notes, and again to leave.

**Status.** A note can be Active, On Hold, Completed or Dropped, or have no status. Use the button under the title, or:

| Status | macOS | Windows and Linux |
| --- | --- | --- |
| None | `⌃⌘1` | `Alt+Shift+1` |
| Active | `⌃⌘2` | `Alt+Shift+2` |
| On Hold | `⌃⌘3` | `Alt+Shift+3` |
| Completed | `⌃⌘4` | `Alt+Shift+4` |
| Dropped | `⌃⌘5` | `Alt+Shift+5` |

## Finding things

**Search** (`⇧⌘F`) looks through titles and text as you type, inside the view you are in. Press `⌥⇧⌘F` to search all notes.

- Part of a word is enough if it is the start: `temp` finds `template`.
- With several words, a note must contain all of them.
- Accents do not matter: `ha noi` finds `Hà Nội`, and `da nang` finds `Đà Nẵng`.
- Notes with the words in the title come first.
- `esc` clears the search.

**Command palette** (`⌘K`) finds notes by title and runs commands. The first character changes what it looks for:

| Start with | To find |
| --- | --- |
| nothing | Notes and commands |
| `>` | Commands only |
| `@` | Notebooks |
| `#` | Tags |

You do not have to type every letter, as long as they are in order: `swth` finds **Switch theme**.

**Find in a note** (`⌘F`) searches the open note. `⌥⌘F` also shows the replace field. `⌘G` goes to the next match.

## Writing

Notes are Markdown. These are the quickest ways to write it.

**The `/` menu.** On an empty line, type `/` and a few letters. Choose with the arrow keys and press `↵`. It offers headings, lists, task list, quote, code block, table, line and link.

**Formatting keys.** With nothing selected, the marks are added and the cursor is put between them. With text selected, the marks go around it. Press the key again inside formatted text to remove the format.

| Key | Result |
| --- | --- |
| `⌘B` | `**bold**` |
| `⌘I` | `*italic*` |
| `⌘U` | `~~strikethrough~~` |
| `` ` `` | `` `code` `` |
| `⌥⌘K` | `[text](address)` |
| `⌘1` to `⌘4` | Heading 1 to 4 |
| `⇧⌘L` | Bulleted list |
| `⇧⌘O` | Numbered list |
| `⇧⌘T` | Task list |
| `⌘'` | Quote |
| `⇧⌘C` | Code block |
| `⇧⌘H` | Horizontal line |

**Lists.** `↵` continues a list. `⇧↵` starts a plain line. `⇥` and `⇧⇥` change the indent.

**Pasting.** Text copied from a web page turns into Markdown. Paste an address over selected text to make a link. `⌥⇧⌘V` pastes plain text.

**What the preview can show**

| Feature | How to write it |
| --- | --- |
| Table | `\| A \| B \|`, see [Tables](#tables) |
| Task | `- [ ] to do` and `- [x] done` |
| Colored code | ```` ```rust ```` and then the code |
| Math | `$x^2$` in a line, `$$` above and below for a block |
| Diagram | ```` ```mermaid ```` and then [Mermaid](https://mermaid.js.org) code |
| Footnote | `text[^1]` and, further down, `[^1]: the note` |

A diagram:

````markdown
```mermaid
flowchart LR
  Idea --> Draft --> Done
```
````

## Tables

Type `/table`, or run **Insert table** from the palette. While the cursor is in a table, keys work on cells and Venus keeps the columns lined up:

| Key | Action |
| --- | --- |
| `⇥` / `⇧⇥` | Next or previous cell |
| `↵` | Same column in the next row |
| `⌘` + arrow | Move to the cell in that direction |
| `⌥↵` | Insert a row |
| `⌥⌘↵` | Insert a column |
| `⇧⌘⌫` | Delete the row |
| `⌥⌘⌫` | Delete the column |
| `⌥⇧⌘` + arrow | Move the row or column |
| `⌥⌘←` / `⌥⌘→` / `⌥⌘↑` / `⌥⌘↓` | Align left, right, center, or not at all |
| `⌘↵` | Leave the table |

## Images

Paste an image into the text, or drag an image file onto it. PNG, JPEG, GIF and WebP work. Images are stored with your notes, so the original file can be moved or deleted.

Put the cursor on the image's Markdown to get size buttons: Auto, Small (30%), Half (50%) and Full (100%). You can also type a width yourself:

```markdown
![Floor plan w:40%](https://example.com/plan.png)
```

## Links between notes

1. Open the note you want to link to.
2. Press `⌘J` and choose **Copy Note Link**.
3. Paste it into another note.

The link looks like `[Title](venus://note/…)`. Click it in the preview to open the note. In the editor, put the cursor on it and click **Open note**, or press `⌃⇧O`.

You can also drag a note or notebook into another app to drop its address there. Those addresses open only inside Venus. Other apps cannot follow them yet.

## Templates

![Choosing a template](images/templates.png)

In an empty note, press `⌘T`. Type to filter, look at the preview, and press `↵`. If the open note already has text, Venus creates a new note instead.

The title, tags and status you already set are kept.

| Category | Templates |
| --- | --- |
| Brainstorming | Feasibility spike, Idea, Options comparison |
| Debugging | Bug fix, Crash bug, Data integrity bug, Dependency bug, Hang bug, Performance improvement, Platform-specific bug, Race condition bug, Security bug, Troubleshooting log |
| Documentation | Architecture decision record (ADR), Server architecture |
| Learning | Codebase exploration, Concept deep dive, Reading summary, Tool hands-on |
| Planning | Architectural changes plan, Feature planning, Implementation plan, Project brief, Refactoring plan, Release plan, Test plan |
| Productivity | Chore, Daily Report, Meeting notes |
| Publishing | Audience analysis, Blog post, Video plan |
| Web development | Page spec, Website design, Website outline |

Many show a filled-in example in the preview. The example is not added to your note.

### Your own templates

- **From scratch:** click **Templates** in the sidebar and press `⌘N`. Every note you make there is a template.
- **From a built-in one:** press `⌘T`, select it and press `⌘↵`. Venus saves a copy for you to change. The original stays as it is.

Your templates come first in the picker, under **Custom**. Tags and status you set on a template are copied to the notes made from it.

Optional settings go at the very top of the template:

```markdown
---
_template:
  title: "{{ 'now' | date: '%Y-%m-%d' }} - Weekly review"
  description: What went well, what did not, what is next
  status: active
---
## Went well

- 
```

| Setting | Meaning |
| --- | --- |
| `title` | Title of the new note. Without it, the template's own title is used |
| `description` | Shown in the picker, and searched |
| `status` | `active`, `on_hold`, `completed` or `dropped`. A status set on the template itself wins |

Two placeholders work in the title and the text:

| Write | Get |
| --- | --- |
| `{{ 'now' \| date: '%Y-%m-%d' }}` | Today's date, such as `2026-03-02` |
| `{% uuid %}` | A random ID |

Date parts: `%Y` year, `%y` short year, `%m` month, `%d` day, `%H` hour, `%M` minute, `%S` second, `%A` weekday, `%a` short weekday, `%B` month name, `%b` short month name.

To keep hints for yourself in a template, put them in a quote whose first line starts with `> # !`. Venus leaves the whole quote out of new notes. If the line is `> # !Example`, the picker shows it as an example.

```markdown
> # !Example
>
> ## Went well
>
> - Shipped the search page
```

## Export, copy and print

Open the note menu with `⌘J`:

| Action | Result |
| --- | --- |
| Export as HTML… | One styled web page, with your images inside the file |
| Copy as HTML | The same page on the clipboard |
| Copy as Simple HTML | Without styling, for mail or a CMS |
| Export as Markdown… | A `.md` file with the title as first heading. Your images go into an `images` folder next to it |
| Copy as Markdown | The same text on the clipboard, without images |
| Print… | `⌥⌘P`. Choose PDF in the print dialog to make a PDF |

When you send a Markdown file to someone, send the `images` folder with it. Images from the web stay links to the web.

## Trash

Deleted notes stay in the Trash until you remove them. Venus never empties it by itself.

- **Restore:** press `R` in the list, or use the button on the note.
- **Delete one forever:** press `⇧⌫`, or use the button. This happens at once and cannot be undone.
- **Empty the Trash:** the bin icon above the list. Venus asks first.

## Your data and backups

Everything is in one SQLite database: notes, images, tags, templates you made, and settings. Nothing is sent anywhere.

| System | Folder |
| --- | --- |
| macOS | `~/Library/Application Support/dev.venus.app` |
| Windows | `%APPDATA%\dev.venus.app` |
| Linux | `~/.local/share/dev.venus.app` |

**Back up:** quit Venus, then copy every file that starts with `venus.db`. The newest changes can be in `venus.db-wal`, so do not copy `venus.db` alone. On macOS:

```bash
cd ~/Library/Application\ Support/dev.venus.app
mkdir -p ~/venus-backup
cp -p venus.db* ~/venus-backup/
```

**Restore:** quit Venus, move the current `venus.db*` files out of the folder, copy the saved ones in, and open Venus. Do not mix files from two backups.

**Update Venus:** back up, quit, and replace the app. Your notes are not inside the app, so they stay. A newer version may change the database, so an older app might not open it again.

## Good to know

Venus does not have these yet:

- sync, accounts or sharing
- importing a folder of files
- changing the shortcuts
- dragging a note onto a notebook. Use `⌃⌘M`
- HTML tags in a note. The preview shows them as text

## All shortcuts

Which keys work depends on where the cursor is. `⌘D` duplicates a note in the list and deletes a line in the text.

### Anywhere

| Action | macOS | Windows and Linux |
| --- | --- | --- |
| Command palette | `⌘K` | `Ctrl+K` |
| New note | `⌘N` | `Ctrl+N` |
| Choose a template | `⌘T` | `Ctrl+T` |
| Save now | `⌘S` | `Ctrl+S` |
| Search | `⇧⌘F` | `Ctrl+Shift+F` |
| Search all notes | `⌥⇧⌘F` | `Ctrl+Alt+Shift+F` |
| Note actions | `⌘J` | `Ctrl+J` |
| Move to notebook | `⌃⌘M` | `Ctrl+Alt+M` |
| Pin or unpin | `⇧⌘P` | `Ctrl+Shift+P` |
| Print | `⌥⌘P` | `Ctrl+Alt+P` |
| Preview | `⌘E` | `Ctrl+E` |
| Side by side | `⌘P` | `Ctrl+P` |
| Show or hide the sidebar | `⌘/` | `Ctrl+/` |
| Distraction-free | `⇧⌘D` | `Ctrl+Shift+D` |
| Full screen | `⌃⌘F` | `F11` |
| Larger or smaller text | `⌘=` / `⌘-` | `Ctrl+=` / `Ctrl+-` |
| Switch theme | `⌥⌘T` | `Ctrl+Alt+T` |
| Close the window | `⌘W` | `Ctrl+W` |

### Getting around

| Action | macOS | Windows and Linux |
| --- | --- | --- |
| Back or forward, outside text | `⌘←` / `⌘→` | `Alt+Left` / `Alt+Right` |
| Next or previous note | `⇧⌘]` / `⇧⌘[` | `Ctrl+Tab` / `Ctrl+Shift+Tab` |
| Next or previous sidebar item | `⇧⌘J` / `⇧⌘K` | `Ctrl+Shift+J` / `Ctrl+Shift+K` |
| Go to the note list | `⌃⌘L` | `Ctrl+Alt+L` |
| Go to the text | `⌘↵` | `Ctrl+Enter` |
| List to sidebar | `⇧⇥` | `Shift+Tab` |

### Note list

| Action | macOS | Windows and Linux |
| --- | --- | --- |
| Next or previous note | `↓` / `↑` | `Down` / `Up` |
| Select more notes | `⇧↓` / `⇧↑` | `Shift+Down` / `Shift+Up` |
| First or last note | `Home` / `End` | `Home` / `End` |
| Edit the title | `↵` or `⇥` | `Enter` or `Tab` |
| Pin | `P` | `P` |
| Move to notebook | `M` | `M` |
| Search | `/` | `/` |
| Duplicate | `⌘D` | `Ctrl+D` |
| Move to the Trash | `⌘⌫` | `Ctrl+Backspace` |
| In the Trash: restore | `R` | `R` |
| In the Trash: delete forever | `⇧⌫` | `Shift+Backspace` |

### Sidebar

| Action | macOS | Windows and Linux |
| --- | --- | --- |
| Move down or up | `↓` / `↑` | `Down` / `Up` |
| Open | `↵` or `⇥` | `Enter` or `Tab` |
| Expand or collapse a notebook | `→` / `←` | `Right` / `Left` |
| New notebook | `⇧⌘N` | `Ctrl+Shift+N` |
| Rename notebook | `F2` | `F2` |
| Delete notebook | `⌘⌫` | `Ctrl+Backspace` |

### Text

Formatting keys are under [Writing](#writing), table keys under [Tables](#tables).

| Action | macOS | Windows and Linux |
| --- | --- | --- |
| Undo or redo | `⌘Z` / `⇧⌘Z` | `Ctrl+Z` / `Ctrl+Shift+Z` |
| New line below or above | `⌘↵` / `⇧⌘↵` | `Ctrl+Enter` / `Ctrl+Shift+Enter` |
| Move the line | `⌥↑` / `⌥↓` | `Alt+Up` / `Alt+Down` |
| Copy the line | `⌥⇧↑` / `⌥⇧↓` | `Alt+Shift+Up` / `Alt+Shift+Down` |
| Delete the line | `⌘D` | `Ctrl+D` |
| Select the line | `⌘L` | `Ctrl+L` |
| Join lines | `⌃J` | `Ctrl+Shift+J` |
| Jump to a line | `⌃G` | `Ctrl+G` |
| Center the cursor line | `⌃L` | |
| Add a cursor above or below | `⌃⇧↑` / `⌃⇧↓` | `Ctrl+Shift+Up` / `Ctrl+Shift+Down` |
| Select every match of the selection | `⌥F3` | `Alt+F3` |
| Sort lines, ignoring case | `F5` | `F9` |
| Sort lines in reverse, ignoring case | `⇧F5` | `Shift+F9` |
| Sort lines | `⌃F5` | `Ctrl+F9` |
| Sort lines in reverse | `⌃⇧F5` | `Ctrl+Shift+F9` |
| Open the link under the cursor | `⌃⇧O` | `Ctrl+Alt+O` |
| Paste as plain text | `⌥⇧⌘V` | `Ctrl+Alt+Shift+V` |

### Find

| Action | macOS | Windows and Linux |
| --- | --- | --- |
| Find | `⌘F` | `Ctrl+F` |
| Find and replace | `⌥⌘F` | `Ctrl+Alt+F` |
| Next or previous match | `⌘G` / `⇧⌘G` | `F3` / `Shift+F3` |
| Find the word under the cursor | `⌘F3` | `Ctrl+F3` |
| Replace all | `⌘↵` | `Ctrl+Enter` |
| Regular expression | `⌥⌘R` | `Alt+R` |
| Match case | `⌥⌘C` | `Alt+C` |
| Close | `esc` | `Escape` |

The complete list, with a few more cursor keys, is in [`src/keymap.ts`](../src/keymap.ts).
