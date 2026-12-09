import { acceptCompletion, closeCompletion, moveCompletionSelection } from "@codemirror/autocomplete";
import {
  closeSearchPanel,
  findNext,
  findPrevious,
  getSearchQuery,
  gotoLine,
  openSearchPanel,
  replaceAll,
  SearchQuery,
  selectSelectionMatches,
  setSearchQuery,
} from "@codemirror/search";
import {
  addCursorAbove,
  addCursorBelow,
  cursorDocEnd,
  cursorDocStart,
  cursorGroupLeft,
  cursorGroupRight,
  cursorSubwordBackward,
  cursorSubwordForward,
  deleteGroupForward,
  deleteLine,
  selectGroupLeft,
  selectGroupRight,
  selectPageUp,
  selectSubwordBackward,
  selectSubwordForward,
} from "@codemirror/commands";
import { EditorView } from "@codemirror/view";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { setImageWidth } from "./editor/image";
import { openLink } from "./editor/link";
import { editorCommands } from "./editor/markdown-commands";
import { insertTable, tableCommands } from "./editor/table";
import { imageSizes } from "./image";
import { bindings, isMac, ownedBy, resolve, type Scope } from "./keymap";
import { copyHtml, copyMarkdown, copyNoteId, copyNoteLink, copyNoteUri, exportHtml, exportMarkdown, printNote } from "./noteActions";
import {
  changeFontSize,
  deleteForever,
  deleteNotebook,
  duplicateNote,
  extendSelection,
  flush,
  goHistory,
  newNote,
  openAt,
  openRelative,
  restoreNote,
  setCollapsed,
  setNotebookDraft,
  setNotebookPopup,
  setPalette,
  setQuery,
  setSort,
  setStatus,
  setView,
  startMoveNotebook,
  toggleDistractionFree,
  togglePin,
  toggleSidebar,
  toggleTheme,
  toggleViewMode,
  trashCurrent,
  useStore,
  type Sort,
  type SortDir,
} from "./store";

export interface Command {
  title?: string;
  run: (view: EditorView | null) => unknown;
}

const inTauri = "__TAURI_INTERNALS__" in window;
const state = useStore.getState;

function focus(selector: string) {
  const el = document.querySelector<HTMLElement>(selector);
  if (!el || !el.offsetParent || getComputedStyle(el).visibility === "hidden") return false;
  el.focus();
  return true;
}

const focusEditor = () => focus(".cm-content") || focus("#note-title");

const navItems = () => [...document.querySelectorAll<HTMLElement>(".sidebar [data-view]")];
const focused = () => document.activeElement as HTMLElement | null;

function sidebarFocus(delta: number) {
  const items = navItems();
  const i = items.indexOf(focused()!);
  items[Math.min(Math.max(i + delta, 0), items.length - 1)]?.focus();
}

function sidebarSelect(delta: number) {
  const items = navItems();
  const i = items.findIndex((el) => el.dataset.view === JSON.stringify(state().view));
  const next = items[Math.min(Math.max(i + delta, 0), items.length - 1)];
  if (next) return setView(JSON.parse(next.dataset.view!));
}

function withNotebook(f: (id: string) => unknown) {
  const id = focused()?.dataset.notebook;
  return id ? f(id) : false;
}

function withCurrentNotebook(f: (id: string) => unknown) {
  const id = focused()?.dataset.notebook ?? state().view.notebookId;
  return id ? f(id) : false;
}

function notebookIconPicker(id: string) {
  const row = document.querySelector<HTMLElement>(`[data-notebook="${CSS.escape(id)}"]`);
  const rect = row?.getBoundingClientRect();
  setNotebookPopup({ id, x: rect ? rect.left + 4 : 80, y: rect ? rect.bottom + 2 : 80, kind: "icon" });
}

function inTrash(f: (id: string) => unknown) {
  const note = state().note;
  return note && note.deletedAt !== null ? f(note.id) : false;
}

async function toggleFullscreen() {
  if (inTauri) {
    const w = getCurrentWindow();
    await w.setFullscreen(!(await w.isFullscreen()));
  } else if (document.fullscreenElement) await document.exitFullscreen();
  else await document.documentElement.requestFullscreen();
}

function bodyToTitle(view: EditorView) {
  const head = view.state.selection.main;
  if (!head.empty || view.state.doc.lineAt(head.head).number !== 1) return false;
  const here = view.coordsAtPos(head.head);
  const top = view.coordsAtPos(0);
  if (here && top && here.top > top.top + 1) return false;
  return focus("#note-title");
}

function pastePlain(view: EditorView) {
  if (view.state.readOnly) return false;
  navigator.clipboard.readText().then((text) => view.dispatch(view.state.replaceSelection(text)), console.error);
  return true;
}

function findWord(next: boolean) {
  return (view: EditorView) => {
    const r = view.state.selection.main;
    const word = r.empty ? view.state.wordAt(r.head) : r;
    if (!word) return false;
    view.dispatch({ effects: setSearchQuery.of(new SearchQuery({ search: view.state.sliceDoc(word.from, word.to) })) });
    return next ? findNext(view) : findPrevious(view);
  };
}

function toggleQuery(key: "regexp" | "caseSensitive") {
  return (view: EditorView) => {
    const q = getSearchQuery(view.state);
    const spec = { search: q.search, caseSensitive: q.caseSensitive, regexp: q.regexp, wholeWord: q.wholeWord, replace: q.replace };
    view.dispatch({ effects: setSearchQuery.of(new SearchQuery({ ...spec, [key]: !q[key] })) });
    return true;
  };
}

function openReplace(view: EditorView) {
  openSearchPanel(view);
  const field = view.dom.querySelector<HTMLInputElement>(".cm-search [name=replace]");
  field?.focus();
  field?.select();
  return true;
}

const scrollLine = (dir: number) => (view: EditorView) => {
  view.scrollDOM.scrollTop += dir * view.defaultLineHeight;
  return true;
};

const sortCommand = (sort: Sort, sortDir: SortDir, title: string): Command => ({ title, run: () => setSort(sort, sortDir) });

const inEditor = (f: (view: EditorView) => boolean) => (view: EditorView | null) => (view ? f(view) : false);

const imageSizeCommand = (label: string) => `image-size-${label.toLowerCase()}`;

const editorTitles: Record<string, string> = {
  bold: "Bold",
  italic: "Italic",
  strikethrough: "Strikethrough",
  "inline-code": "Inline code",
  "heading-1": "Heading 1",
  "heading-2": "Heading 2",
  "heading-3": "Heading 3",
  "heading-4": "Heading 4",
  "bullet-list": "Bulleted list",
  "numbered-list": "Numbered list",
  "task-list": "Task list",
  blockquote: "Blockquote",
  "code-block": "Code block",
  "horizontal-rule": "Horizontal rule",
  "insert-link": "Insert link",
  "newline-continue": "New line, continue list or quote",
  "newline-plain": "Plain new line",
  "blank-line-below": "Insert blank line below",
  "line-above": "Insert line above",
  indent: "Indent",
  unindent: "Unindent",
  "move-line-up": "Move line up",
  "move-line-down": "Move line down",
  "copy-line-up": "Copy line up",
  "copy-line-down": "Copy line down",
  "select-line": "Select line",
  "join-lines": "Join lines",
  "sort-lines": "Sort lines",
  "reverse-sort-lines": "Reverse sort lines",
  "sort-lines-insensitive": "Sort lines, ignore case",
  "reverse-sort-lines-insensitive": "Reverse sort lines, ignore case",
  undo: "Undo",
  redo: "Redo",
  "undo-selection": "Undo selection",
  "redo-selection": "Redo selection",
  "table-insert-row": "Table: insert row",
  "table-leave": "Table: leave table",
  "table-align-left": "Table: align column left",
  "table-align-right": "Table: align column right",
  "table-align-center": "Table: align column center",
  "table-align-none": "Table: remove column alignment",
  "table-row-up": "Table: move row up",
  "table-row-down": "Table: move row down",
  "table-column-left": "Table: move column left",
  "table-column-right": "Table: move column right",
  "table-delete-column": "Table: delete column",
  "table-insert-column": "Table: insert column",
  "table-delete-row": "Table: delete row",
};

export const commands: Record<string, Command> = {
  palette: { run: () => setPalette(state().palette ? null : "all") },
  "new-note": { title: "New note", run: newNote },
  "choose-template": {
    title: "Choose template",
    run: () => (state().view.template || state().view.trashed ? false : setPalette("template")),
  },
  save: { title: "Save now", run: flush },
  fullscreen: { title: "Toggle full screen", run: toggleFullscreen },
  "font-bigger": { title: "Increase font size", run: () => changeFontSize(1) },
  "font-smaller": { title: "Decrease font size", run: () => changeFontSize(-1) },
  theme: { title: "Switch theme", run: toggleTheme },
  "close-window": { title: "Close window", run: () => (inTauri ? getCurrentWindow().close() : window.close()) },
  "toggle-preview": { title: "Toggle preview", run: () => toggleViewMode("preview") },
  "toggle-split": { title: "Toggle side by side", run: () => toggleViewMode("split") },
  "toggle-sidebar": { title: "Toggle sidebar", run: toggleSidebar },
  "distraction-free": { title: "Toggle distraction free", run: toggleDistractionFree },
  "sort-updated-desc": sortCommand("updated", "desc", "Sort by updated, newest first"),
  "sort-updated-asc": sortCommand("updated", "asc", "Sort by updated, oldest first"),
  "sort-created-desc": sortCommand("created", "desc", "Sort by created, newest first"),
  "sort-created-asc": sortCommand("created", "asc", "Sort by created, oldest first"),
  "sort-title-asc": sortCommand("title", "asc", "Sort by title, A to Z"),
  "sort-title-desc": sortCommand("title", "desc", "Sort by title, Z to A"),
  back: { title: "Back", run: () => goHistory(-1) },
  forward: { title: "Forward", run: () => goHistory(1) },
  "next-note": { title: "Next note", run: () => openRelative(1) },
  "prev-note": { title: "Previous note", run: () => openRelative(-1) },
  "select-next": { title: "Extend selection down", run: () => extendSelection(1) },
  "select-prev": { title: "Extend selection up", run: () => extendSelection(-1) },
  "first-note": { title: "First note", run: () => openAt(0) },
  "last-note": { title: "Last note", run: () => openAt(state().notes.length - 1) },
  "next-sidebar-item": { title: "Next sidebar item", run: () => sidebarSelect(1) },
  "prev-sidebar-item": { title: "Previous sidebar item", run: () => sidebarSelect(-1) },
  "focus-list": { title: "Focus note list", run: () => focus(".items") },
  "focus-editor": { title: "Focus editor", run: focusEditor },
  "focus-sidebar": { title: "Focus sidebar", run: () => focus(".sidebar [data-view][tabindex='0']") },
  search: {
    title: "Search notes",
    run: () => {
      if (!focus("#search")) return false;
      document.querySelector<HTMLInputElement>("#search")!.select();
    },
  },
  "search-all": {
    title: "Search all notes",
    run: () => {
      setView({});
      return commands.search.run(null);
    },
  },
  "clear-search": {
    run: () => {
      setQuery("");
      focus(".items");
    },
  },
  "focus-title": { title: "Focus title", run: () => focus("#note-title") },
  "note-menu": {
    title: "Note actions",
    run: () => {
      const button = document.querySelector<HTMLButtonElement>(".note-menu > button");
      if (!button || button.disabled || !button.offsetParent) return false;
      button.click();
    },
  },
  "duplicate-note": { title: "Duplicate note", run: duplicateNote },
  "trash-note": { title: "Move note to trash", run: trashCurrent },
  "move-to-notebook": {
    title: "Move to notebook",
    run: () => (state().note?.deletedAt === null ? setPalette("move") : false),
  },
  pin: { title: "Pin or unpin", run: togglePin },
  "copy-note-link": { title: "Copy note link", run: copyNoteLink },
  "copy-note-uri": { title: "Copy note URI", run: copyNoteUri },
  "copy-note-id": { title: "Copy note ID", run: copyNoteId },
  "export-html": { title: "Export as HTML", run: exportHtml },
  "copy-html": { title: "Copy as HTML", run: () => copyHtml(false) },
  "copy-simple-html": { title: "Copy as simple HTML", run: () => copyHtml(true) },
  "export-markdown": { title: "Export as Markdown", run: exportMarkdown },
  "copy-markdown": { title: "Copy as Markdown", run: copyMarkdown },
  print: { title: "Print", run: printNote },
  "restore-note": { title: "Restore note", run: () => inTrash(restoreNote) },
  "delete-forever": { title: "Delete note forever", run: () => inTrash(deleteForever) },
  "status-none": { title: "Set status: None", run: () => setStatus("none") },
  "status-active": { title: "Set status: Active", run: () => setStatus("active") },
  "status-hold": { title: "Set status: On Hold", run: () => setStatus("on_hold") },
  "status-completed": { title: "Set status: Completed", run: () => setStatus("completed") },
  "status-dropped": { title: "Set status: Dropped", run: () => setStatus("dropped") },

  "sidebar-down": { run: () => sidebarFocus(1) },
  "sidebar-up": { run: () => sidebarFocus(-1) },
  "sidebar-expand": { run: () => withNotebook((id) => setCollapsed(id, false)) },
  "sidebar-collapse": { run: () => withNotebook((id) => setCollapsed(id, true)) },
  "sidebar-open": {
    run: () => {
      const view = focused()?.dataset.view;
      if (!view) return false;
      setView(JSON.parse(view));
      focus(".items");
    },
  },
  "rename-notebook": { title: "Rename notebook", run: () => withNotebook((id) => setNotebookDraft({ id })) },
  "new-notebook": { title: "New notebook", run: () => setNotebookDraft({ parentId: null }) },
  "delete-notebook": { title: "Delete notebook", run: () => withNotebook(deleteNotebook) },
  "notebook-icon": { title: "Change notebook icon", run: () => withCurrentNotebook(notebookIconPicker) },
  "move-notebook": { title: "Move notebook", run: () => withCurrentNotebook(startMoveNotebook) },
  "leave-search": {
    run: () => {
      if (!focus(".items")) return false;
      openRelative(0);
    },
  },
  "title-to-body": { run: () => focus(".cm-content") },
  "title-to-tags": {
    run: () => {
      const add = document.querySelector<HTMLButtonElement>(".ed-tags .tag.add");
      if (!add) return focus(".cm-content");
      add.click();
    },
  },
  "body-to-title": { run: inEditor(bodyToTitle) },
  "suggest-next": { run: inEditor(moveCompletionSelection(true)) },
  "suggest-prev": { run: inEditor(moveCompletionSelection(false)) },
  "suggest-accept": { run: inEditor(acceptCompletion) },
  "suggest-close": { run: inEditor(closeCompletion) },

  ...Object.fromEntries(
    Object.entries({ ...editorCommands, ...tableCommands }).map(([id, cmd]) => [id, { title: editorTitles[id], run: inEditor(cmd) }]),
  ),
  "delete-line": { title: "Delete line", run: inEditor(deleteLine) },
  "insert-table": { title: "Insert table", run: inEditor(insertTable) },
  "add-cursor-above": { title: "Add cursor above", run: inEditor(addCursorAbove) },
  "add-cursor-below": { title: "Add cursor below", run: inEditor(addCursorBelow) },
  "subword-left": { run: inEditor(cursorSubwordBackward) },
  "subword-right": { run: inEditor(cursorSubwordForward) },
  "select-subword-left": { run: inEditor(selectSubwordBackward) },
  "select-subword-right": { run: inEditor(selectSubwordForward) },
  "doc-start": { run: inEditor(cursorDocStart) },
  "doc-end": { run: inEditor(cursorDocEnd) },
  "scroll-line-up": { run: inEditor(scrollLine(-1)) },
  "scroll-line-down": { run: inEditor(scrollLine(1)) },
  "word-left": { run: inEditor(cursorGroupLeft) },
  "word-right": { run: inEditor(cursorGroupRight) },
  "select-word-left": { run: inEditor(selectGroupLeft) },
  "select-word-right": { run: inEditor(selectGroupRight) },
  "delete-word-after": { run: inEditor(deleteGroupForward) },
  "select-page-up": { run: inEditor(selectPageUp) },
  "select-matches": { title: "Select all matches of selection", run: inEditor(selectSelectionMatches) },
  "paste-plain": { title: "Paste as plain text", run: inEditor(pastePlain) },
  "go-to-line": { title: "Jump to line", run: inEditor(gotoLine) },
  "center-line": {
    title: "Center cursor line",
    run: inEditor((view) => {
      view.dispatch({ effects: EditorView.scrollIntoView(view.state.selection.main.head, { y: "center" }) });
      return true;
    }),
  },
  "open-link": { title: "Open link under cursor", run: inEditor(openLink) },
  ...Object.fromEntries(imageSizes.map(([label, width]) => [imageSizeCommand(label), { title: `Image size: ${label.toLowerCase()}`, run: inEditor(setImageWidth(width)) }])),
  find: { title: "Find", run: inEditor(openSearchPanel) },
  replace: { title: "Replace", run: inEditor(openReplace) },
  "find-next": { title: "Find next", run: inEditor(findNext) },
  "find-previous": { title: "Find previous", run: inEditor(findPrevious) },
  "find-word": { title: "Find word under cursor", run: inEditor(findWord(true)) },
  "find-word-previous": { title: "Find word under cursor, previous", run: inEditor(findWord(false)) },
  "replace-all": { title: "Replace all", run: inEditor(replaceAll) },
  "toggle-regex": { title: "Find: toggle regex", run: inEditor(toggleQuery("regexp")) },
  "toggle-case": { title: "Find: toggle case sensitive", run: inEditor(toggleQuery("caseSensitive")) },
  "close-find": { title: "Close find", run: inEditor(closeSearchPanel) },
};

export const currentView = () => {
  const dom = document.querySelector<HTMLElement>(".cm-editor");
  return dom ? EditorView.findFromDOM(dom) : null;
};

const editorScoped = new Set(bindings.filter((b) => b.scope === "editor" || b.scope === "table" || b.scope === "find").map((b) => b.command)).add("insert-table");
for (const [label] of imageSizes) editorScoped.add(imageSizeCommand(label));

export function runCommand(id: string) {
  const view = currentView();
  const result = commands[id]?.run(view);
  if (editorScoped.has(id) && view && !view.hasFocus && !view.dom.querySelector(".cm-panel :focus")) view.focus();
  return result;
}

export function runEditorKey(view: EditorView, e: KeyboardEvent) {
  if (e.isComposing) return false;
  const scope = (e.target as Element).closest(".cm-search") ? "find" : "editor";
  const suggest = scope === "editor" && ownedBy(e, "suggest");
  if (suggest && commands[suggest].run(view) !== false) return true;
  const table = scope === "editor" && ownedBy(e, "table");
  if (table && commands[table].run(view) !== false) return true;
  const id = ownedBy(e, scope);
  return !!id && commands[id]?.run(view) !== false;
}

const localScopes = new Set<Scope>(["editor", "find", "tags", "palette"]);

function scopeOf(el: Element | null): Scope {
  if (state().palette) return "palette";
  if (!el) return "global";
  if (el.closest(".cm-search")) return "find";
  if (el.classList.contains("cm-content")) return "editor";
  if (el.id === "note-title") return "title";
  if (el.id === "search") return "search";
  if (el.classList.contains("tag-input")) return "tags";
  if (el.classList.contains("items")) return "list";
  if (el.matches(".sidebar [data-view]")) return "sidebar";
  return "global";
}

const isText = (el: Element | null) =>
  !!el && (el.matches("input:not([type=checkbox]), textarea, select") || (el as HTMLElement).isContentEditable);

export function installShortcuts() {
  const onKey = (e: KeyboardEvent) => {
    if (e.isComposing) return;
    const el = document.activeElement;
    const scope = scopeOf(el);
    const binding = resolve(e, scope, isMac, isText(el));
    if (!binding || localScopes.has(binding.scope)) return;
    if (scope === "palette" && binding.command !== "palette") setPalette(null);
    if (commands[binding.command]?.run(currentView()) === false) return;
    e.preventDefault();
    e.stopPropagation();
  };
  window.addEventListener("keydown", onKey, true);
  return () => window.removeEventListener("keydown", onKey, true);
}
