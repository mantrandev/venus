import { noteMarkdown } from "./export";
import { noteLink, noteUri } from "./notelink";
import { useStore } from "./store";
import type { Note } from "./types";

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
