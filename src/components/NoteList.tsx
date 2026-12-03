import { memo, useCallback, useEffect, useRef, useState } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { useShallow } from "zustand/react/shallow";
import { keyFor } from "../keymap";
import { deleteForever, newNote, openNote, restoreNote, trashNote, setQuery, setSort, toggleSidebar, useStore, type Sort, type SortDir } from "../store";
import type { NoteSummary } from "../types";
import { Icon } from "./icons";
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

type RowMenu = { x: number; y: number; note: NoteSummary };

function NoteContextMenu({ menu, close }: { menu: RowMenu; close: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const trashed = menu.note.deletedAt !== null;

  useEffect(() => {
    ref.current?.querySelector<HTMLElement>("button")?.focus();
    const away = (e: Event) => {
      if (!ref.current?.contains(e.target as Node)) close();
    };
    document.addEventListener("mousedown", away);
    document.addEventListener("wheel", away);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("wheel", away);
    };
  }, [close]);

  const items: [string, (id: string) => unknown][] = trashed
    ? [
        ["Restore", restoreNote],
        ["Delete Forever", deleteForever],
      ]
    : [["Move to Trash", trashNote]];

  return (
    <div
      ref={ref}
      className="menu context-menu"
      role="menu"
      style={{ left: Math.min(menu.x, window.innerWidth - 190), top: Math.min(menu.y, window.innerHeight - 80) }}
      onKeyDown={(e) => e.key === "Escape" && close()}
    >
      {items.map(([label, run]) => (
        <button
          key={label}
          role="menuitem"
          className="row"
          onClick={() => {
            close();
            run(menu.note.id);
          }}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

const NoteItem = memo(function NoteItem({ note, on, onMenu }: { note: NoteSummary; on: boolean; onMenu: (menu: RowMenu) => void }) {
  const trashed = note.deletedAt !== null;
  return (
    <div
      id={`note-${note.id}`}
      className={on ? "item on" : "item"}
      role="option"
      aria-selected={on}
      onClick={() => openNote(note.id)}
      onContextMenu={(e) => {
        e.preventDefault();
        onMenu({ x: e.clientX, y: e.clientY, note });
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
            <button className="btn" onClick={() => restoreNote(note.id)}>
              Restore
            </button>
            <button className="btn danger" onClick={() => deleteForever(note.id)}>
              Delete forever
            </button>
          </span>
        )}
      </div>
    </div>
  );
});

export function NoteList() {
  const { notes, query, sort, sortDir, trashed, loaded, openId, title } = useStore(
    useShallow((s) => ({
      title: s.view.trashed
        ? "Trash"
        : s.view.pinned
          ? "Pinned"
          : s.view.status
            ? statusLabel[s.view.status]
            : s.view.tag
              ? `#${s.view.tag}`
              : (s.notebooks.find((n) => n.id === s.view.notebookId)?.name ?? "All Notes"),
      notes: s.notes,
      query: s.query,
      sort: s.sort,
      sortDir: s.sortDir,
      trashed: !!s.view.trashed,
      loaded: s.loaded,
      openId: s.note?.id,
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
        <button className="iconbtn" aria-label="New note" title={`New note (${keyFor("new-note")})`} onClick={newNote}>
          <Icon name="compose" />
        </button>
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
        <label className="iconbtn sortbtn" title="Sort">
          <Icon name="sort" />
          <select
            className="sort"
            aria-label="Sort notes"
            value={`${sort}:${sortDir}`}
            onChange={(e) => {
              const [key, dir] = e.target.value.split(":");
              setSort(key as Sort, dir as SortDir);
            }}
          >
            <option value="updated:desc">Updated, newest first</option>
            <option value="updated:asc">Updated, oldest first</option>
            <option value="created:desc">Created, newest first</option>
            <option value="created:asc">Created, oldest first</option>
            <option value="title:asc">Title A–Z</option>
            <option value="title:desc">Title Z–A</option>
          </select>
        </label>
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
                <NoteItem note={notes[v.index]} on={notes[v.index].id === openId} onMenu={setMenu} />
              </div>
            ))}
          </div>
        )}
      </div>
      {menu && <NoteContextMenu menu={menu} close={closeMenu} />}
    </section>
  );
}
