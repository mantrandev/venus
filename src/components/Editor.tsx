import { runCommand } from "../commands";
import { keyFor } from "../keymap";
import { edit, setPalette, toggleDistractionFree, toggleViewMode, useStore } from "../store";
import type { Notebook } from "../types";
import { Icon, notebookIcon } from "./icons";
import { NoteMenu } from "./NoteMenu";
import { MarkdownEditor } from "./MarkdownEditor";
import { Preview } from "./Preview";
import { StatusMenu } from "./StatusMenu";
import { TagInput } from "./TagInput";

function path(notebooks: Notebook[], id: string | null): string[] {
  const nb = notebooks.find((n) => n.id === id);
  return nb ? [...path(notebooks, nb.parentId), nb.name] : [];
}

export function Editor() {
  const note = useStore((s) => s.note);
  const viewMode = useStore((s) => s.viewMode);
  const notebooks = useStore((s) => s.notebooks);
  const full = useStore((s) => s.distractionFree);
  const saveState = useStore((s) => s.saveState);
  const canBack = useStore((s) => s.canBack);
  const canForward = useStore((s) => s.canForward);
  const fullLabel = full ? "Show sidebar and list" : "Hide sidebar and list";
  const fullBtn = (
    <button className="iconbtn" aria-label={fullLabel} aria-pressed={full} title={`${fullLabel} (${keyFor("distraction-free")})`} onClick={toggleDistractionFree}>
      <Icon name={full ? "collapse" : "expand"} />
    </button>
  );

  if (!note) {
    return (
      <main className="editor">
        <div className="ed-head" data-tauri-drag-region>
          {fullBtn}
        </div>
        <p className="empty center">No note selected</p>
      </main>
    );
  }

  const trashed = note.deletedAt !== null;
  const viewing = viewMode === "preview";
  const viewLabel = viewing ? "Viewing. Switch to editing" : "Editing. Switch to preview";
  const nbPath = path(notebooks, note.notebookId);
  const crumb = trashed ? ["Trash"] : nbPath.length ? nbPath : ["Notes"];

  return (
    <main className="editor">
      <div className="ed-head" data-tauri-drag-region>
        <div className="ed-nav" data-tauri-drag-region>
          {fullBtn}
          <button className="iconbtn" aria-label="Back" disabled={!canBack} title={`Back (${keyFor("back")})`} onClick={() => runCommand("back")}>
            <Icon name="back" />
          </button>
          <button className="iconbtn" aria-label="Forward" disabled={!canForward} title={`Forward (${keyFor("forward")})`} onClick={() => runCommand("forward")}>
            <Icon name="forward" />
          </button>
        </div>
        <div className="ed-actions" data-tauri-drag-region>
          {saveState === "error" && (
            <span className="save-error" role="alert">
              Not saved
            </span>
          )}
          <button className="iconbtn" aria-label={viewLabel} title={`${viewLabel} (${keyFor("toggle-preview")})`} onClick={() => toggleViewMode("preview")}>
            <Icon name={viewing ? "eye" : "pencil"} />
          </button>
          <button
            className={viewMode === "split" ? "iconbtn on" : "iconbtn"}
            aria-label="Side by side"
            aria-pressed={viewMode === "split"}
            title={`Side by side (${keyFor("toggle-split")})`}
            onClick={() => toggleViewMode("split")}
          >
            <Icon name="split" />
          </button>
          <NoteMenu />
        </div>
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
      <div className="ed-meta">
        <button className="crumb" aria-label="Move to notebook" title={`${crumb.join(" › ")}. Move to notebook (${keyFor("move-to-notebook")})`} disabled={trashed} onClick={() => setPalette("move")}>
          <Icon name={notebookIcon(notebooks.find((n) => n.id === note.notebookId))} />
          <span className="label">{crumb[crumb.length - 1]}</span>
        </button>
        <StatusMenu status={note.status} disabled={trashed} />
        <TagInput key={note.id} tags={note.tags} disabled={trashed} />
      </div>
      <div className={`panes ${viewMode}`} onScrollCapture={(e) => e.currentTarget.classList.toggle("scrolled", (e.target as HTMLElement).scrollTop > 0)}>
        {viewMode !== "preview" && <MarkdownEditor noteId={note.id} value={note.body} readOnly={trashed} />}
        {viewMode !== "edit" && <Preview body={note.body} readOnly={trashed} />}
        {!trashed && !note.isTemplate && !note.body && viewMode !== "preview" && (
          <p className="hint">
            Just start typing, press <kbd>/</kbd> for formatting, or
            <button onClick={() => runCommand("choose-template")}>
              Choose a template <kbd>{keyFor("choose-template")}</kbd>
            </button>
          </p>
        )}
      </div>
    </main>
  );
}
