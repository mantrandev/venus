import { Fragment } from "react";
import { keyFor } from "../keymap";
import { edit, setViewMode, togglePin, useStore, type ViewMode } from "../store";
import type { Notebook } from "../types";
import { Icon, type IconName } from "./icons";
import { MarkdownEditor } from "./MarkdownEditor";
import { Preview } from "./Preview";
import { StatusBar } from "./StatusBar";
import { StatusMenu } from "./StatusMenu";
import { TagInput } from "./TagInput";

const modes: [ViewMode, string, IconName][] = [
  ["edit", "Edit", "pencil"],
  ["split", "Split", "split"],
  ["preview", "Preview", "eye"],
];

function path(notebooks: Notebook[], id: string | null): string[] {
  const nb = notebooks.find((n) => n.id === id);
  return nb ? [...path(notebooks, nb.parentId), nb.name] : [];
}

export function Editor() {
  const note = useStore((s) => s.note);
  const viewMode = useStore((s) => s.viewMode);
  const notebooks = useStore((s) => s.notebooks);

  if (!note) {
    return (
      <main className="editor">
        <div className="ed-head" data-tauri-drag-region />
        <p className="empty center">No note selected</p>
      </main>
    );
  }

  const trashed = note.deletedAt !== null;
  const nbPath = path(notebooks, note.notebookId);
  const crumb = trashed ? ["Trash"] : nbPath.length ? nbPath : ["Notes"];

  return (
    <main className="editor">
      <div className="ed-head" data-tauri-drag-region>
        <span className="crumb">
          {crumb.map((c, i) => (
            <Fragment key={i}>
              {i > 0 && <span>›</span>}
              {c}
            </Fragment>
          ))}
        </span>
        <StatusMenu status={note.status} disabled={trashed} />
        <div className="seg" role="group" aria-label="View mode" title={`Preview ${keyFor("toggle-preview")}, side by side ${keyFor("toggle-split")}`}>
          {modes.map(([mode, label, icon]) => (
            <button key={mode} className={viewMode === mode ? "on" : undefined} aria-pressed={viewMode === mode} aria-label={label} title={label} onClick={() => setViewMode(mode)}>
              <Icon name={icon} />
            </button>
          ))}
        </div>
        <button
          className={note.pinned ? "iconbtn pinned" : "iconbtn"}
          aria-label={note.pinned ? "Unpin" : "Pin"}
          aria-pressed={note.pinned}
          title={`${note.pinned ? "Unpin" : "Pin"} (${keyFor("pin")})`}
          disabled={trashed}
          onClick={togglePin}
        >
          <Icon name="star" />
        </button>
      </div>
      <input
        id="note-title"
        className="title"
        aria-label="Title"
        placeholder="Untitled"
        autoComplete="off"
        value={note.title}
        readOnly={trashed}
        onChange={(e) => edit({ title: e.target.value })}
      />
      <TagInput key={note.id} tags={note.tags} disabled={trashed} />
      <div className={`panes ${viewMode}`}>
        {viewMode !== "preview" && <MarkdownEditor noteId={note.id} value={note.body} readOnly={trashed} />}
        {viewMode !== "edit" && <Preview body={note.body} readOnly={trashed} />}
      </div>
      <StatusBar body={note.body} />
    </main>
  );
}
