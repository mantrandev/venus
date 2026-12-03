import { useEffect, useRef, useState } from "react";
import { keyFor } from "../keymap";
import { duplicateNote, setPalette, togglePin, trashCurrent, useStore } from "../store";
import { Icon } from "./icons";

function copyMarkdown() {
  const note = useStore.getState().note;
  if (note) navigator.clipboard.writeText(`# ${note.title}\n\n${note.body}`);
}

export function NoteMenu({ pinned, disabled }: { pinned: boolean; disabled: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const groups: [string, () => unknown, string?][][] = [
    [
      ["Move to Notebook…", () => setPalette("move"), keyFor("move-to-notebook")],
      ["Duplicate", duplicateNote],
      [pinned ? "Unpin" : "Pin to Top", togglePin, keyFor("pin")],
    ],
    [["Copy as Markdown", copyMarkdown]],
    [["Move to Trash", trashCurrent]],
  ];

  return (
    <div className="note-menu" ref={ref} onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
      <button className="iconbtn" aria-haspopup="menu" aria-expanded={open} aria-label="Note actions" title="Note actions" disabled={disabled} onClick={() => setOpen(!open)}>
        <Icon name="more" />
      </button>
      {open && (
        <div className="menu" role="menu">
          {groups.map((group, g) => (
            <div className="menu-group" key={g}>
              {group.map(([label, run, keys]) => (
                <button
                  key={label}
                  role="menuitem"
                  className="row"
                  onClick={() => {
                    setOpen(false);
                    run();
                  }}
                >
                  <span className="label">{label}</span>
                  {keys && <kbd>{keys}</kbd>}
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
