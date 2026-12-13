import { memo, useCallback, useEffect, useRef, useState } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { useShallow } from "zustand/react/shallow";
import { keyFor } from "../keymap";
import { startDrag } from "../drag";
import { noteUri } from "../notelink";
import { deleteForever, dropNote, emptyTrash, newNote, openNote, restoreNote, selectRange, setQuery, toggleSelected, toggleSidebar, useStore } from "../store";
import type { NoteSummary } from "../types";
import { Icon } from "./icons";
import { NoteActions } from "./NoteMenu";
import { SortMenu } from "./SortMenu";
import { Dot, statusLabel } from "./StatusMenu";

function ago(ms: number) {
  const diff = Date.now() - ms;
  if (diff < 60_000) return "Just now";
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m ago`;
  const d = new Date(ms);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (d >= today) return `${Math.floor(diff / 3_600_000)}h ago`;
  if (d.getTime() >= today.getTime() - 86_400_000) return "Yesterday";
  if (d.getTime() >= today.getTime() - 6 * 86_400_000) return d.toLocaleDateString("en-US", { weekday: "short" });
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

type RowMenu = { x: number; y: number };

const NoteItem = memo(function NoteItem({
  note,
  on,
  picked,
  reorder,
  onMenu,
}: {
  note: NoteSummary;
  on: boolean;
  picked: boolean;
  reorder: boolean;
  onMenu: (menu: RowMenu) => void;
}) {
  const trashed = note.deletedAt !== null;
  return (
    <div
      id={`note-${note.id}`}
      className={on ? "item on" : picked ? "item picked" : "item"}
      role="option"
      aria-selected={on || picked}
      data-note={note.id}
      onMouseDown={(e) => e.shiftKey && e.preventDefault()}
      onClick={(e) => {
        if (e.shiftKey) selectRange(note.id);
        else if (e.metaKey || e.ctrlKey) toggleSelected(note.id);
        else openNote(note.id);
      }}
      draggable={!trashed}
      onDragStart={(e) => {
        const { selected } = useStore.getState();
        const uris = (selected.includes(note.id) ? selected : [note.id]).map(noteUri).join("\n");
        startDrag(e, "data-note", uris, false, reorder ? (over, place) => dropNote(note.id, over, place === "after") : undefined);
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        const at = { x: e.clientX, y: e.clientY };
        if (picked) onMenu(at);
        else openNote(note.id).then(() => onMenu(at));
      }}
    >
      <h4>
        <Dot status={note.status} />
        <span>{note.title || "Untitled"}</span>
        {note.pinned && <Icon name="star" className="ico pin" />}
      </h4>
      {note.snippet && <p>{note.snippet}</p>}
      <div className="meta">
        <span>{ago(note.deletedAt ?? note.updatedAt)}</span>
        {note.tags.map((t) => (
          <span key={t} className="tag">
            {t}
          </span>
        ))}
        {trashed && (
          <span className="item-actions" onClick={(e) => e.stopPropagation()}>
            <button className="btn" onClick={() => restoreNote(note.id, [note.id])}>
              Restore
            </button>
            <button className="btn danger" onClick={() => deleteForever(note.id, [note.id])}>
              Delete forever
            </button>
          </span>
        )}
      </div>
    </div>
  );
});

function EmptyTrash({ count }: { count: number }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  return (
    <div className="trash-menu" ref={ref}>
      <button className="iconbtn" aria-label="Empty Trash" title="Empty Trash" aria-haspopup="menu" aria-expanded={open} disabled={count === 0} onClick={() => setOpen(!open)}>
        <Icon name="trash" />
      </button>
      {open && (
        <div className="menu" role="menu">
          <div className="menu-group">
            <h6>{`Delete ${count} ${count === 1 ? "note" : "notes"} forever?`}</h6>
            <button
              role="menuitem"
              className="row danger"
              autoFocus
              onClick={() => {
                setOpen(false);
                emptyTrash();
              }}
            >
              Empty Trash
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function NoteList() {
  const { notes, query, trashed, loaded, openId, title, selected, selectEdge } = useStore(
    useShallow((s) => ({
      title: s.view.trashed
        ? "Trash"
        : s.view.template
          ? "Templates"
          : s.view.pinned
            ? "Pinned"
            : s.view.status
              ? statusLabel[s.view.status]
              : s.view.tag
                ? `#${s.view.tag}`
                : (s.notebooks.find((n) => n.id === s.view.notebookId)?.name ?? "All Notes"),
      notes: s.notes,
      query: s.query,
      trashed: !!s.view.trashed,
      loaded: s.loaded,
      openId: s.note?.id,
      selected: s.selected,
      selectEdge: s.selectEdge,
    })),
  );
  const scroller = useRef<HTMLDivElement>(null);
  const virtual = useVirtualizer({
    count: notes.length,
    getScrollElement: () => scroller.current,
    estimateSize: () => 108,
    overscan: 6,
    getItemKey: (i) => notes[i].id,
  });

  const openIndex = notes.findIndex((n) => n.id === openId);
  useEffect(() => {
    if (openIndex >= 0) virtual.scrollToIndex(openIndex);
  }, [openIndex]);

  const edgeIndex = notes.findIndex((n) => n.id === selectEdge);
  useEffect(() => {
    if (edgeIndex >= 0) virtual.scrollToIndex(edgeIndex);
  }, [edgeIndex]);

  const [menu, setMenu] = useState<RowMenu | null>(null);
  const closeMenu = useCallback(() => setMenu(null), []);
  const empty = query.trim() ? `No results for “${query.trim()}”` : trashed ? "Trash is empty" : "No notes";

  return (
    <section className="list" aria-label="Notes">
      <div className="list-head" data-tauri-drag-region>
        <button className="iconbtn" aria-label="Toggle sidebar" title={`Toggle sidebar (${keyFor("toggle-sidebar")})`} onClick={toggleSidebar}>
          <Icon name="sidebar" />
        </button>
        <h2 className="list-title">{title}</h2>
        {trashed ? (
          <EmptyTrash count={notes.length} />
        ) : (
          <button className="iconbtn" aria-label="New note" title={`New note (${keyFor("new-note")})`} onClick={newNote}>
            <Icon name="compose" />
          </button>
        )}
      </div>
      <div className="list-search">
        <label className="search">
          <Icon name="search" />
          <input
            id="search"
            type="search"
            aria-label="Search notes"
            placeholder="Search"
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <SortMenu />
      </div>
      <div
        className="items"
        ref={scroller}
        tabIndex={0}
        role="listbox"
        aria-label="Note list"
        aria-activedescendant={openId ? `note-${openId}` : undefined}
      >
        {loaded && notes.length === 0 ? (
          <p className="empty">{empty}</p>
        ) : (
          <div style={{ height: virtual.getTotalSize(), position: "relative" }}>
            {virtual.getVirtualItems().map((v) => (
              <div
                key={v.key}
                data-index={v.index}
                ref={virtual.measureElement}
                className="vrow"
                style={{ transform: `translateY(${v.start}px)` }}
              >
                <NoteItem note={notes[v.index]} on={notes[v.index].id === openId} picked={selected.includes(notes[v.index].id)} reorder={!query.trim()} onMenu={setMenu} />
              </div>
            ))}
          </div>
        )}
      </div>
      {menu && (
        <NoteActions
          className="menu context-menu"
          close={closeMenu}
          style={{ left: Math.min(menu.x, window.innerWidth - 236), top: Math.min(menu.y, window.innerHeight - (trashed ? 80 : 410)) }}
        />
      )}
    </section>
  );
}
