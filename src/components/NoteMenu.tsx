import { useEffect, useRef, useState } from "react";
import { keyFor } from "../keymap";
import { copyHtml, copyMarkdown, copyNoteId, copyNoteLink, copyNoteUri, exportHtml, exportMarkdown, printNote } from "../noteActions";
import { deleteForever, duplicateNote, restoreNote, setPalette, togglePin, trashCurrent, trashNote, useStore } from "../store";
import { Icon } from "./icons";

type Item = { label: string; run: () => unknown; keys?: string; danger?: boolean };

function groupsFor(id: string, pinned: boolean, trashed: boolean, count: number): Item[][] {
  const notes = count > 1 ? ` ${count} Notes` : "";
  if (trashed) {
    return [
      [{ label: `Restore${notes}`, run: () => restoreNote(id), keys: keyFor("restore-note") }],
      [{ label: `Delete${notes} Forever`, run: () => deleteForever(id), keys: keyFor("delete-forever"), danger: true }],
    ];
  }
  if (count > 1) return [[{ label: `Move${notes} to Trash`, run: () => trashNote(id), keys: keyFor("trash-note"), danger: true }]];
  return [
    [
      { label: "Move to Notebook…", run: () => setPalette("move"), keys: keyFor("move-to-notebook") },
      { label: "Duplicate", run: duplicateNote, keys: keyFor("duplicate-note") },
      { label: pinned ? "Unpin" : "Pin to Top", run: togglePin, keys: keyFor("pin") },
    ],
    [
      { label: "Copy Note Link", run: copyNoteLink },
      { label: "Copy Note URI", run: copyNoteUri },
      { label: "Copy Note ID", run: copyNoteId },
    ],
    [{ label: "Move to Trash", run: trashCurrent, keys: keyFor("trash-note"), danger: true }],
    [
      { label: "Export as HTML…", run: exportHtml },
      { label: "Copy as HTML", run: () => copyHtml(false) },
      { label: "Copy as Simple HTML", run: () => copyHtml(true) },
      { label: "Export as Markdown…", run: exportMarkdown },
      { label: "Copy as Markdown", run: copyMarkdown },
      { label: "Print…", run: printNote, keys: keyFor("print") },
    ],
  ];
}

export function NoteActions({ close, style, className }: { close: (refocus: boolean) => void; style?: React.CSSProperties; className: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const note = useStore((s) => s.note);
  const count = useStore((s) => s.selected.length);
  const inTrash = useStore((s) => !!s.view.trashed);

  useEffect(() => {
    ref.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus();
    const away = (e: Event) => {
      if (!ref.current?.contains(e.target as Node)) close(false);
    };
    document.addEventListener("mousedown", away);
    document.addEventListener("wheel", away);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("wheel", away);
    };
  }, [close]);

  if (!note) return null;

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") close(true);
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const items = [...(ref.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? [])];
    const i = items.indexOf(document.activeElement as HTMLElement) + (e.key === "ArrowDown" ? 1 : -1);
    items[(i + items.length) % items.length]?.focus();
  };

  return (
    <div ref={ref} className={className} role="menu" style={style} onKeyDown={onKeyDown}>
      {groupsFor(note.id, note.pinned, count > 1 ? inTrash : note.deletedAt !== null, count).map((group, g) => (
        <div className="menu-group" key={g}>
          {group.map((item) => (
            <button
              key={item.label}
              role="menuitem"
              className={item.danger ? "row danger" : "row"}
              onClick={() => {
                close(false);
                item.run();
              }}
            >
              <span className="label">{item.label}</span>
              {item.keys && <kbd>{item.keys}</kbd>}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}

export function NoteMenu() {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);

  return (
    <div className="note-menu">
      <button
        ref={button}
        className="iconbtn"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Note actions"
        title={`Note actions (${keyFor("note-menu")})`}
        onMouseDown={(e) => open && e.stopPropagation()}
        onClick={() => setOpen(!open)}
      >
        <Icon name="more" />
      </button>
      {open && (
        <NoteActions
          className="menu"
          close={(refocus) => {
            setOpen(false);
            if (refocus) button.current?.focus();
          }}
        />
      )}
    </div>
  );
}
