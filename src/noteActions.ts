import { article, noteMarkdown, page } from "./export";
import { noteLink, noteUri } from "./notelink";
import { useStore } from "./store";
import exportCss from "./styles/export.css?inline";
import proseCss from "./styles/prose.css?inline";
import tokensCss from "./styles/tokens.css?inline";
import type { Note } from "./types";

const pageCss = [tokensCss, exportCss, proseCss].join("\n");

const current = () => useStore.getState().note;

function copyText(text: (note: Note) => string) {
  const note = current();
  if (!note) return false;
  return navigator.clipboard.writeText(text(note));
}

export const copyNoteLink = () => copyText((n) => noteLink(n.id, n.title));
export const copyNoteUri = () => copyText((n) => noteUri(n.id));
export const copyNoteId = () => copyText((n) => n.id);
export const copyMarkdown = () => copyText((n) => noteMarkdown(n.title, n.body));

function copyRich(html: string) {
  const blob = (type: string) => new Blob([html], { type });
  return navigator.clipboard.write([new ClipboardItem({ "text/html": blob("text/html"), "text/plain": blob("text/plain") })]);
}

export function copyHtml(simple: boolean) {
  const note = current();
  if (!note) return false;
  const content = article(note.title, note.body);
  return copyRich(simple ? content : page(note.title, content, pageCss));
}
