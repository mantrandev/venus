import { convertFileSrc, invoke } from "@tauri-apps/api/core";
import type { Counts, Note, NoteFilter, NotePatch, NoteSummary, Notebook, Status, TagCount } from "./types";

const inTauri = "__TAURI_INTERNALS__" in window;

function call<T>(cmd: string, args: Record<string, unknown> = {}): Promise<T> {
  if (inTauri) return invoke<T>(cmd, args);
  try {
    return Promise.resolve(structuredClone(memory[cmd](args)) as T);
  } catch (e) {
    return Promise.reject(String(e));
  }
}

export const api = {
  listNotebooks: () => call<Notebook[]>("list_notebooks"),
  createNotebook: (name: string, parentId?: string) => call<Notebook>("create_notebook", { name, parentId }),
  renameNotebook: (id: string, name: string) => call<Notebook>("rename_notebook", { id, name }),
  setNotebookIcon: (id: string, icon: string | null) => call<Notebook>("set_notebook_icon", { id, icon }),
  moveNotebook: (id: string, parentId: string | null) => call<Notebook>("move_notebook", { id, parentId }),
  placeNotebook: (id: string, parentId: string | null, index: number) => call<Notebook>("place_notebook", { id, parentId, index }),
  deleteNotebook: (id: string) => call<void>("delete_notebook", { id }),
  listNotes: (filter: NoteFilter) => call<NoteSummary[]>("list_notes", { filter }),
  getNote: (id: string) => call<Note>("get_note", { id }),
  createNote: (notebookId?: string, template?: boolean) => call<Note>("create_note", { notebookId, template }),
  updateNote: (id: string, patch: NotePatch) => call<Note>("update_note", { id, patch }),
  reorderNotes: (ids: string[]) => call<void>("reorder_notes", { ids }),
  trashNote: (id: string) => call<void>("trash_note", { id }),
  restoreNote: (id: string) => call<void>("restore_note", { id }),
  deleteNoteForever: (id: string) => call<void>("delete_note_forever", { id }),
  emptyTrash: () => call<void>("empty_trash"),
  listTags: () => call<TagCount[]>("list_tags"),
  getCounts: () => call<Counts>("get_counts"),
  getSetting: (key: string) => call<string | null>("get_setting", { key }),
  setSetting: (key: string, value: string) => call<void>("set_setting", { key, value }),
  saveTextFile: (name: string, contents: string) => call<boolean>("save_text_file", { name, contents }),
  saveMarkdownFile: (name: string, contents: string) => call<boolean>("save_markdown_file", { name, contents }),
  fileDataUrl: async (id: string) => {
    if (inTauri) return invoke<string>("file_data_url", { id });
    const blob = await (await fetch(files.get(id)!)).blob();
    return new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.readAsDataURL(blob);
    });
  },
  saveFile: async (file: Blob) => {
    if (inTauri) return invoke<string>("save_file", new Uint8Array(await file.arrayBuffer()));
    const id = crypto.randomUUID();
    files.set(id, URL.createObjectURL(file));
    return id;
  },
  fileUrl: (id: string) => (inTauri ? convertFileSrc(id, "venusfile") : (files.get(id) ?? "")),
};

const files = new Map<string, string>();

type NotebookRow = Omit<Notebook, "noteCount">;

const t0 = Date.now();
const min = 60_000;
const notebooks: NotebookRow[] = [
  ["inbox", "Inbox", null],
  ["projects", "Projects", null],
  ["venus", "Venus", "projects"],
  ["dotfiles", "Dotfiles", "projects"],
  ["learning", "Learning", null],
  ["journal", "Journal", null],
].map(([id, name, parentId], position) => ({ id: id!, name: name!, parentId, position, icon: null }));

const notes: Note[] = (
  [
    ["venus", "Venus storage layer", "active", ["rust", "sql"], 2,
      "## Decisions\n\nOne SQLite file in the app data folder. Search uses `FTS5` so results show while typing.\n\n- [x] WAL mode\n- [x] Migrations at startup\n- [ ] Debounced autosave\n\n```rust\npub fn search(db: &Db, q: &str) -> Vec<Hit> {\n    // bm25 ranks title above body\n    db.query(\"SELECT id FROM notes_fts WHERE notes_fts MATCH ?1\", q)\n}\n```\n\nRanking uses $\\text{bm25}(t, b) = w_t t + w_b b$.\n"],
    ["venus", "Keyboard map draft", "on_hold", ["design"], 60,
      "Every action reachable without the mouse. Palette first, then list, then editor.\n\n| Keys | Action |\n| --- | --- |\n| Mod+N | New note |\n| Mod+K | Palette |\n"],
    ["learning", "Reading: local-first software", "none", ["idea"], 26 * 60,
      "Seven ideals. The network is optional, your work is always available.\n"],
    ["dotfiles", "Set up signing for macOS builds", "completed", ["howto"], 3 * 24 * 60,
      "Developer ID, notarize, staple. Script the whole thing once.\n"],
    ["journal", "Journal — Nov 28", "none", [], 5 * 24 * 60,
      "Slow morning. Finished the palette interaction and it finally feels right.\n"],
    ["inbox", "Plugin API sketch", "dropped", ["idea"], 12 * 24 * 60,
      "Too early. Revisit after the core is stable.\n"],
  ] as [string, string, Status, string[], number, string][]
).map(([notebookId, title, status, tags, ago, body], i) => ({
  id: `n${i}`,
  notebookId,
  title,
  body,
  snippet: snippet(body),
  status,
  pinned: i === 0,
  tags,
  createdAt: t0 - ago * min,
  updatedAt: t0 - ago * min,
  deletedAt: null,
  isTemplate: false,
}));

const order = notes.map((n) => n.id);

const deletedNotebooks = new Set<string>();

const settings = new Map<string, string>();

function snippet(body: string) {
  return body
    .replace(/^\s*(```.*|[#>]+|[-*+]\s+(\[[ xX]\]\s*)?|\d+[.)]\s+)/gm, "")
    .replace(/[*_`~|$]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 160);
}

const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const words = (s: string) => fold(s).split(/[^\p{L}\p{N}]+/u).filter(Boolean);

function descendants(id: string): string[] {
  return [id, ...notebooks.filter((nb) => nb.parentId === id).flatMap((nb) => descendants(nb.id))];
}

function find<T extends { id: string }>(rows: T[], id: string): T {
  const row = rows.find((r) => r.id === id);
  if (!row) throw new Error("not found");
  return row;
}

const live = () => notes.filter((n) => n.deletedAt === null && !n.isTemplate);

function summary({ body: _b, createdAt: _c, ...rest }: Note): NoteSummary {
  return rest;
}

const memory: Record<string, (a: any) => unknown> = {
  list_notebooks: () =>
    notebooks.filter((nb) => !deletedNotebooks.has(nb.id)).map((nb) => {
      const ids = descendants(nb.id);
      return { ...nb, noteCount: live().filter((n) => n.notebookId && ids.includes(n.notebookId)).length };
    }),
  create_notebook: ({ name, parentId }) => {
    const nb = { id: crypto.randomUUID(), name, parentId: parentId ?? null, position: notebooks.length, icon: null };
    notebooks.push(nb);
    return { ...nb, noteCount: 0 };
  },
  rename_notebook: ({ id, name }) => {
    const nb = find(notebooks, id);
    nb.name = name;
    return { ...nb, noteCount: 0 };
  },
  set_notebook_icon: ({ id, icon }) => {
    const nb = find(notebooks, id);
    nb.icon = icon;
    return { ...nb, noteCount: 0 };
  },
  move_notebook: ({ id, parentId }) => {
    if (parentId && descendants(id).includes(parentId)) throw new Error("cannot move a notebook into itself");
    const nb = find(notebooks, id);
    nb.parentId = parentId;
    nb.position = notebooks.length;
    return { ...nb, noteCount: 0 };
  },
  place_notebook: ({ id, parentId, index }) => {
    if (parentId && descendants(id).includes(parentId)) throw new Error("cannot move a notebook into itself");
    const nb = find(notebooks, id);
    nb.parentId = parentId;
    const siblings = notebooks.filter((x) => x.parentId === parentId && x.id !== id).sort((a, b) => a.position - b.position);
    siblings.splice(index, 0, nb);
    siblings.forEach((x, i) => (x.position = i));
    return { ...nb, noteCount: 0 };
  },
  delete_notebook: ({ id }) => {
    const ids = descendants(id);
    for (const n of notes) if (n.notebookId && ids.includes(n.notebookId)) n.deletedAt ??= Date.now();
    for (const nid of ids) deletedNotebooks.add(nid);
  },
  list_notes: ({ filter }: { filter: NoteFilter }) => {
    const ids = filter.notebookId ? descendants(filter.notebookId) : null;
    const q = words(filter.query ?? "");
    const rows = notes.filter(
      (n) =>
        (filter.trashed ? n.deletedAt !== null : n.deletedAt === null) &&
        ((filter.trashed && filter.template === undefined) || n.isTemplate === !!filter.template) &&
        (!ids || (n.notebookId !== null && ids.includes(n.notebookId))) &&
        (!filter.status || n.status === filter.status) &&
        (!filter.tag || n.tags.includes(filter.tag)) &&
        (filter.pinned === undefined || n.pinned === filter.pinned) &&
        q.every((w) => words(n.title + " " + n.body).some((x) => x.startsWith(w))),
    );
    const titleHits = (n: Note) => q.filter((w) => words(n.title).some((x) => x.startsWith(w))).length;
    const key = filter.sort ?? "updated";
    const dir = (filter.sortDir ?? (key === "title" ? "asc" : "desc")) === "asc" ? 1 : -1;
    rows.sort((a, b) =>
      q.length
        ? titleHits(b) - titleHits(a)
        : Number(b.pinned) - Number(a.pinned) ||
          (key === "manual"
            ? order.indexOf(a.id) - order.indexOf(b.id)
            : dir * (key === "title" ? a.title.localeCompare(b.title) : key === "created" ? a.createdAt - b.createdAt : a.updatedAt - b.updatedAt)),
    );
    return rows.map(summary);
  },
  get_note: ({ id }) => find(notes, id),
  create_note: ({ notebookId, template }) => {
    const now = Date.now();
    const note: Note = {
      id: crypto.randomUUID(), notebookId: notebookId ?? null, title: "", body: "", snippet: "", status: "none",
      pinned: false, tags: [], createdAt: now, updatedAt: now, deletedAt: null, isTemplate: !!template,
    };
    notes.push(note);
    order.unshift(note.id);
    return note;
  },
  update_note: ({ id, patch }: { id: string; patch: NotePatch }) => {
    const note = find(notes, id);
    const bump = (Object.keys(patch) as (keyof NotePatch)[]).some(
      (k) => k !== "pinned" && JSON.stringify(patch[k]) !== JSON.stringify(note[k]),
    );
    Object.assign(note, patch);
    note.snippet = snippet(note.body);
    if (bump) note.updatedAt = Date.now();
    return note;
  },
  reorder_notes: ({ ids }: { ids: string[] }) => {
    const slots = ids.map((id) => order.indexOf(id)).sort((a, b) => a - b);
    ids.forEach((id, i) => (order[slots[i]] = id));
  },
  trash_note: ({ id }) => {
    find(notes, id).deletedAt = Date.now();
  },
  restore_note: ({ id }) => {
    const note = find(notes, id);
    note.deletedAt = null;
    for (let nb = notebooks.find((x) => x.id === note.notebookId); nb; nb = notebooks.find((x) => x.id === nb!.parentId)) deletedNotebooks.delete(nb.id);
  },
  empty_trash: () => {
    for (const n of notes.filter((x) => x.deletedAt !== null)) notes.splice(notes.indexOf(n), 1);
  },
  delete_note_forever: ({ id }) => {
    notes.splice(notes.indexOf(find(notes, id)), 1);
  },
  list_tags: () => {
    const counts = new Map<string, number>();
    for (const n of live()) for (const t of n.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
    return [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => a.name.localeCompare(b.name));
  },
  get_counts: () => {
    const byStatus: Record<Status, number> = { none: 0, active: 0, on_hold: 0, completed: 0, dropped: 0 };
    for (const n of live()) byStatus[n.status]++;
    const trash = notes.filter((n) => n.deletedAt !== null).length;
    const templates = notes.filter((n) => n.deletedAt === null && n.isTemplate).length;
    return { all: live().length, pinned: live().filter((n) => n.pinned).length, trash, templates, byStatus };
  },
  get_setting: ({ key }) => settings.get(key) ?? null,
  set_setting: ({ key, value }) => {
    settings.set(key, value);
  },
  save_markdown_file: (args) => memory.save_text_file(args),
  save_text_file: ({ name, contents }) => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([contents]));
    a.download = name;
    a.click();
    URL.revokeObjectURL(a.href);
    return true;
  },
};
