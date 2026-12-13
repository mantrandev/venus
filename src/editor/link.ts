import { StateField, type EditorState } from "@codemirror/state";
import { showTooltip, type EditorView, type Tooltip } from "@codemirror/view";
import { openUrl } from "@tauri-apps/plugin-opener";
import { keyFor } from "../keymap";
import { noteIdFromUri, notebookIdFromUri } from "../notelink";
import { openNoteLink, openNotebookLink } from "../store";

const inTauri = "__TAURI_INTERNALS__" in window;
const pattern = /\[[^\]]*\]\(([^)\s]+)[^)]*\)|((?:https?:\/\/|venus:\/\/(?:note|notebook)\/)[^\s<>)]+)/g;

export function linkAt(state: EditorState) {
  const head = state.selection.main.head;
  const line = state.doc.lineAt(head);
  const at = head - line.from;
  for (const m of line.text.matchAll(pattern)) {
    if (m.index <= at && at <= m.index + m[0].length && line.text[m.index - 1] !== "!") return { from: line.from + m.index, url: m[1] ?? m[2] };
  }
  return null;
}

function open(url: string) {
  const id = noteIdFromUri(url);
  if (id) {
    void openNoteLink(id);
    return;
  }
  const notebookId = notebookIdFromUri(url);
  if (notebookId) {
    void openNotebookLink(notebookId);
    return;
  }
  if (inTauri) openUrl(url).catch(console.error);
  else window.open(url, "_blank", "noreferrer");
}

export function openLink(view: EditorView) {
  const link = linkAt(view.state);
  if (link) open(link.url);
  return !!link;
}

type LinkTip = Tooltip & { url: string };

function tip(state: EditorState, prev: LinkTip | null): LinkTip | null {
  const link = state.selection.main.empty ? linkAt(state) : null;
  if (!link) return null;
  if (prev && prev.pos === link.from && prev.url === link.url) return prev;
  const { url } = link;
  return {
    url,
    pos: link.from,
    above: true,
    create() {
      const dom = document.createElement("button");
      dom.className = "cm-link-tip";
      const key = keyFor("open-link");
      const label = noteIdFromUri(url) ? "Open note" : notebookIdFromUri(url) ? "Open notebook" : "Open URL";
      dom.textContent = key ? `${label} (${key})` : label;
      dom.onmousedown = (e) => {
        e.preventDefault();
        open(url);
      };
      return { dom };
    },
  };
}

export const linkTooltip = StateField.define<LinkTip | null>({
  create: (state) => tip(state, null),
  update: (value, tr) => (tr.docChanged || tr.selection ? tip(tr.state, value) : value),
  provide: (f) => showTooltip.from(f),
});
