import { create } from "zustand";
import { api } from "./api";
import type { Place } from "./drag";
import { fillIn, withoutGuides, type Template } from "./templates";
import type { Counts, Note, NoteFilter, NotePatch, NoteSummary, Notebook, Status, TagCount } from "./types";

export type Theme = "light" | "dark";
export type ViewMode = "edit" | "split" | "preview";
export type Sort = NonNullable<NoteFilter["sort"]>;
export type SortDir = NonNullable<NoteFilter["sortDir"]>;
export type Draft = { parentId: string | null } | { id: string } | null;
export type NotebookPopup = { id: string; x: number; y: number; kind: "menu" | "icon" } | null;
export type View = Pick<NoteFilter, "notebookId" | "status" | "tag" | "pinned" | "trashed" | "template">;

const systemDark = window.matchMedia("(prefers-color-scheme: dark)");
const modes: ViewMode[] = ["edit", "split", "preview"];
const sorts: Sort[] = ["updated", "created", "title", "manual"];

interface State {
  notebooks: Notebook[];
  tags: TagCount[];
  counts: Counts | null;
  view: View;
  query: string;
  sort: Sort;
  sortDir: SortDir;
  notes: NoteSummary[];
  loaded: boolean;
  note: Note | null;
  saveState: "saved" | "saving" | "error";
  cursor: { line: number; col: number };
  canBack: boolean;
  canForward: boolean;
  theme: Theme;
  themeChosen: boolean;
  viewMode: ViewMode;
  palette: null | "all" | "move" | "template" | "move-notebook";
  sidebarHidden: boolean;
  distractionFree: boolean;
  fontSize: number;
  collapsed: string[];
  notebookDraft: Draft;
  notebookPopup: NotebookPopup;
  movingNotebook: string | null;
  selected: string[];
  selectEdge: string | null;
}

export const useStore = create<State>(() => ({
  notebooks: [],
  tags: [],
  counts: null,
  view: {},
  query: "",
  sort: "updated",
  sortDir: "desc",
  notes: [],
  loaded: false,
  note: null,
  saveState: "saved",
  cursor: { line: 1, col: 1 },
  canBack: false,
  canForward: false,
  theme: systemDark.matches ? "dark" : "light",
  themeChosen: false,
  viewMode: "split",
  palette: null,
  sidebarHidden: false,
  distractionFree: false,
  fontSize: 13,
  collapsed: [],
  notebookDraft: null,
  notebookPopup: null,
  movingNotebook: null,
  selected: [],
  selectEdge: null,
}));

const set = useStore.setState;
const get = useStore.getState;

let pending: { id: string; patch: NotePatch } | null = null;
let saveTimer: number | undefined;
let searchTimer: number | undefined;
let listSeq = 0;
let history: string[] = [];
let historyAt = -1;
let anchor: string | null = null;

export async function refreshSide() {
  const [notebooks, tags, counts] = await Promise.all([api.listNotebooks(), api.listTags(), api.getCounts()]);
  set({ notebooks, tags, counts });
}

export async function loadNotes() {
  const seq = ++listSeq;
  const { view, query, sort, sortDir } = get();
  const notes = await api.listNotes({ ...view, query: query.trim() || undefined, sort, sortDir });
  if (seq !== listSeq) return;
  const selected = get().selected.filter((id) => notes.some((n) => n.id === id));
  set({ notes, loaded: true, selected: selected.length > 1 ? selected : [] });
}

export async function init() {
  const [theme, viewMode, sidebarHidden, distractionFree, fontSize, sort, sortDir] = await Promise.all(
    ["theme", "viewMode", "sidebarHidden", "distractionFree", "fontSize", "sort", "sortDir"].map(api.getSetting),
  );
  if (theme === "light" || theme === "dark") set({ theme, themeChosen: true });
  if (viewMode && modes.includes(viewMode as ViewMode)) set({ viewMode: viewMode as ViewMode });
  set({ sidebarHidden: sidebarHidden === "true", distractionFree: distractionFree === "true" });
  if (Number(fontSize) > 0) set({ fontSize: Number(fontSize) });
  if (sorts.includes(sort as Sort)) set({ sort: sort as Sort, sortDir: sortDir === "asc" ? "asc" : "desc" });
  systemDark.addEventListener("change", (e) => {
    if (!get().themeChosen) set({ theme: e.matches ? "dark" : "light" });
  });
  await Promise.all([refreshSide(), loadNotes()]);
  const first = get().notes[0];
  if (first) await openNote(first.id);
}

export async function flush() {
  window.clearTimeout(saveTimer);
  if (!pending) return;
  const { id, patch } = pending;
  pending = null;
  set({ saveState: "saving" });
  try {
    const { body: _b, createdAt: _c, ...saved } = await api.updateNote(id, patch);
    set((s) => ({
      notes: s.notes.map((n) => (n.id === id ? saved : n)),
      saveState: pending ? "saving" : "saved",
    }));
  } catch (e) {
    console.error(e);
    set({ saveState: "error" });
  }
}

export function edit(patch: NotePatch) {
  const note = get().note;
  if (!note || note.deletedAt !== null) return;
  if (pending && pending.id !== note.id) void flush();
  set({ note: { ...note, ...patch }, saveState: "saving" });
  pending = { id: note.id, patch: { ...pending?.patch, ...patch } };
  window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(flush, 400);
}

async function editNow(patch: NotePatch) {
  edit(patch);
  await flush();
  await Promise.all([refreshSide(), loadNotes()]);
}

function visit(id: string) {
  if (history[historyAt] === id) return;
  history = [...history.slice(0, historyAt + 1), id];
  historyAt = history.length - 1;
  syncNav();
}

function syncNav() {
  set({ canBack: historyAt > 0, canForward: historyAt < history.length - 1 });
}

export async function openNote(id: string, record = true) {
  await flush();
  const note = await api.getNote(id);
  anchor = null;
  set({ note, cursor: { line: 1, col: 1 }, saveState: "saved", selected: [], selectEdge: null });
  if (record) visit(id);
}

export async function goHistory(delta: 1 | -1) {
  for (let i = historyAt + delta; i >= 0 && i < history.length; i += delta) {
    try {
      await openNote(history[i], false);
      historyAt = i;
      syncNav();
      return;
    } catch {
      continue;
    }
  }
}

export function openAt(index: number) {
  const { notes, note } = get();
  const target = notes[Math.min(Math.max(index, 0), notes.length - 1)];
  if (target && target.id !== note?.id) return openNote(target.id);
}

export function openRelative(delta: number) {
  const { notes, note } = get();
  const i = notes.findIndex((n) => n.id === note?.id);
  return openAt(i < 0 ? 0 : i + delta);
}

export async function openFromPalette(id: string) {
  if (!get().notes.some((n) => n.id === id)) {
    set({ view: {}, query: "" });
    await loadNotes();
  }
  await openNote(id);
}

export async function openNoteLink(id: string) {
  try {
    await api.getNote(id);
  } catch {
    return false;
  }
  await openFromPalette(id);
  return true;
}

export async function openNotebookLink(id: string) {
  if (!get().notebooks.some((n) => n.id === id)) return false;
  set({ query: "" });
  await setView({ notebookId: id });
  return true;
}

export async function setView(view: View) {
  set({ view });
  await loadNotes();
  const { note, notes } = get();
  if (get().view !== view || !note || notes.some((n) => n.id === note.id)) return;
  await flush();
  anchor = null;
  set({ note: null, cursor: { line: 1, col: 1 } });
}

export function setQuery(query: string) {
  set({ query });
  window.clearTimeout(searchTimer);
  searchTimer = window.setTimeout(loadNotes, 80);
}

export async function setSort(sort: Sort, sortDir: SortDir) {
  set({ sort, sortDir });
  api.setSetting("sort", sort);
  api.setSetting("sortDir", sortDir);
  await loadNotes();
}

export async function newNote() {
  await flush();
  const { view } = get();
  const note = await api.createNote(view.notebookId, view.template);
  if (!view.notebookId && !view.template) set({ view: {} });
  set({ query: "", note, saveState: "saved", cursor: { line: 1, col: 1 } });
  visit(note.id);
  await Promise.all([refreshSide(), loadNotes()]);
  requestAnimationFrame(() => document.getElementById("note-title")?.focus());
}

export async function dropNote(id: string, overId: string, after: boolean) {
  const { notes, sort } = get();
  const moved = notes.find((n) => n.id === id);
  const rest = notes.filter((n) => n.id !== id);
  const i = rest.findIndex((n) => n.id === overId);
  if (!moved || i < 0) return;
  rest.splice(i + (after ? 1 : 0), 0, moved);
  set({ notes: rest });
  await api.reorderNotes(rest.map((n) => n.id));
  if (sort === "manual") await loadNotes();
  else await setSort("manual", "asc");
}

function selectBetween(from: string, to: string) {
  const { notes } = get();
  const i = notes.findIndex((n) => n.id === from);
  const j = notes.findIndex((n) => n.id === to);
  if (i < 0 || j < 0) return;
  anchor = from;
  set({ selected: notes.slice(Math.min(i, j), Math.max(i, j) + 1).map((n) => n.id), selectEdge: to });
}

export function selectRange(id: string) {
  const start = anchor ?? get().note?.id;
  selectBetween(start && get().notes.some((n) => n.id === start) ? start : id, id);
}

export function toggleSelected(id: string) {
  const { selected, note } = get();
  const base = selected.length ? selected : note ? [note.id] : [];
  anchor = id;
  set({ selected: base.includes(id) ? base.filter((s) => s !== id) : [...base, id], selectEdge: id });
}

export function extendSelection(delta: number) {
  const { notes, note, selectEdge } = get();
  const from = anchor ?? note?.id;
  const i = notes.findIndex((n) => n.id === (selectEdge ?? from));
  if (!from || i < 0) return;
  selectBetween(from, notes[Math.min(Math.max(i + delta, 0), notes.length - 1)].id);
}

const selectionOr = (id: string) => {
  const { selected } = get();
  return selected.length > 1 ? selected : [id];
};

async function removeFromList(ids: string[], action: (id: string) => Promise<void>) {
  await flush();
  const { notes, note } = get();
  const i = notes.findIndex((n) => ids.includes(n.id));
  for (const id of ids) await action(id);
  const rest = notes.filter((n) => !ids.includes(n.id));
  anchor = null;
  set({ notes: rest, selected: [], selectEdge: null });
  if (note && ids.includes(note.id)) {
    const next = rest[Math.min(Math.max(i, 0), rest.length - 1)];
    if (next) await openNote(next.id);
    else set({ note: null });
  }
  await Promise.all([refreshSide(), loadNotes()]);
}

export const trashNote = (id: string, ids = selectionOr(id)) => removeFromList(ids, api.trashNote);
export const restoreNote = (id: string, ids = selectionOr(id)) => removeFromList(ids, api.restoreNote);
export const deleteForever = (id: string, ids = selectionOr(id)) => removeFromList(ids, api.deleteNoteForever);

export async function emptyTrash() {
  await flush();
  await api.emptyTrash();
  if (get().note?.deletedAt != null) set({ note: null });
  await Promise.all([refreshSide(), loadNotes()]);
}

export function trashCurrent() {
  const note = get().note;
  if (note && note.deletedAt === null) return trashNote(note.id);
}

export async function duplicateNote() {
  const note = get().note;
  if (!note || note.deletedAt !== null) return;
  await flush();
  const copy = await api.createNote(note.notebookId ?? undefined);
  await api.updateNote(copy.id, { title: note.title, body: note.body, status: note.status, tags: note.tags });
  await Promise.all([refreshSide(), loadNotes()]);
  await openNote(copy.id);
}

export async function applyTemplate(template: Template) {
  await flush();
  const { note, view } = get();
  const { tags, status } = template;
  const title = fillIn(template.title);
  const body = fillIn(withoutGuides(template.body));
  if (note && note.deletedAt === null && !note.isTemplate && !note.body) {
    return editNow({
      title: note.title || title,
      body,
      tags: [...new Set([...note.tags, ...tags])],
      status: note.status === "none" ? status : note.status,
    });
  }
  const created = await api.createNote(view.notebookId);
  await api.updateNote(created.id, { title, body, tags, status });
  if (!view.notebookId) set({ view: {} });
  set({ query: "" });
  await Promise.all([refreshSide(), loadNotes()]);
  await openNote(created.id);
}

export async function editTemplate(template: Template) {
  await flush();
  let { id } = template;
  if (!template.custom) {
    id = (await api.createNote(undefined, true)).id;
    const { title, body, tags, status } = template;
    await api.updateNote(id, { title, body, tags, status });
  }
  set({ view: { template: true }, query: "" });
  await Promise.all([refreshSide(), loadNotes()]);
  await openNote(id);
}

export function moveToNotebook(notebookId: string) {
  if (get().note?.deletedAt === null) return editNow({ notebookId });
}

export function togglePin() {
  const note = get().note;
  if (note && note.deletedAt === null) return editNow({ pinned: !note.pinned });
}

export function setStatus(status: Status) {
  if (get().note?.deletedAt === null) return editNow({ status });
}

export function setTags(tags: string[]) {
  if (get().note?.deletedAt === null) return editNow({ tags });
}

export function toggleTheme() {
  const theme = get().theme === "dark" ? "light" : "dark";
  set({ theme, themeChosen: true });
  api.setSetting("theme", theme);
}

export function setViewMode(viewMode: ViewMode) {
  set({ viewMode });
  api.setSetting("viewMode", viewMode);
}

export function toggleViewMode(mode: "split" | "preview") {
  setViewMode(get().viewMode === mode ? "edit" : mode);
}

export function toggleSidebar() {
  const sidebarHidden = !get().sidebarHidden;
  set({ sidebarHidden });
  api.setSetting("sidebarHidden", String(sidebarHidden));
}

export function toggleDistractionFree() {
  const distractionFree = !get().distractionFree;
  set({ distractionFree });
  api.setSetting("distractionFree", String(distractionFree));
}

export function changeFontSize(delta: number) {
  const fontSize = Math.min(24, Math.max(10, get().fontSize + delta));
  set({ fontSize });
  api.setSetting("fontSize", String(fontSize));
}

export function setPalette(palette: State["palette"]) {
  set({ palette });
}

export function setNotebookDraft(notebookDraft: Draft) {
  set({ notebookDraft });
}

export function setCollapsed(id: string, collapsed: boolean) {
  set((s) => ({ collapsed: collapsed ? [...new Set([...s.collapsed, id])] : s.collapsed.filter((x) => x !== id) }));
}

export async function createNotebook(name: string, parentId?: string, icon?: string | null) {
  const nb = await api.createNotebook(name, parentId);
  if (icon) await api.setNotebookIcon(nb.id, icon);
  await refreshSide();
}

export async function renameNotebook(id: string, name: string) {
  await api.renameNotebook(id, name);
  await refreshSide();
}

export function setNotebookPopup(notebookPopup: NotebookPopup) {
  set({ notebookPopup });
}

export async function setNotebookIcon(id: string, icon: string | null) {
  await api.setNotebookIcon(id, icon);
  await refreshSide();
}

export function startMoveNotebook(id: string) {
  set({ movingNotebook: id, palette: "move-notebook" });
}

export async function moveNotebook(id: string, parentId: string | null) {
  await api.moveNotebook(id, parentId);
  if (parentId) setCollapsed(parentId, false);
  await refreshSide();
}

export async function dropNotebook(id: string, overId: string, place: Place) {
  const { notebooks, collapsed } = get();
  const moved = notebooks.find((n) => n.id === id);
  const over = notebooks.find((n) => n.id === overId);
  if (!moved || !over) return;
  const first = place === "after" && !collapsed.includes(overId) && notebooks.some((n) => n.parentId === overId);
  const parentId = place === "into" || first ? overId : over.parentId;
  for (let p: string | null = parentId; p; p = notebooks.find((n) => n.id === p)?.parentId ?? null) if (p === id) return;
  const siblings = notebooks.filter((n) => n.parentId === parentId && n.id !== id).sort((a, b) => a.position - b.position);
  const index = place === "into" ? siblings.length : first ? 0 : siblings.findIndex((n) => n.id === overId) + (place === "after" ? 1 : 0);
  siblings.splice(index, 0, { ...moved, parentId });
  const placed = new Map(siblings.map((n, position) => [n.id, { ...n, position }]));
  set({ notebooks: notebooks.map((n) => placed.get(n.id) ?? n) });
  if (place === "into") setCollapsed(overId, false);
  await api.placeNotebook(id, parentId, index);
  await refreshSide();
}

export async function deleteNotebook(id: string) {
  await flush();
  await api.deleteNotebook(id);
  const { view, note } = get();
  if (view.notebookId) set({ view: {} });
  if (note && note.notebookId !== null) {
    const fresh = await api.getNote(note.id);
    set({ note: fresh });
  }
  await Promise.all([refreshSide(), loadNotes()]);
}
