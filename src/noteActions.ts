import { api } from "./api";
import { article, embedImages, fileName, noteMarkdown, page } from "./export";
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

function copyRich(html: Promise<string>) {
  const blob = async (type: string) => new Blob([await html], { type });
  return navigator.clipboard.write([new ClipboardItem({ "text/html": blob("text/html"), "text/plain": blob("text/plain") })]);
}

export function copyHtml(simple: boolean) {
  const note = current();
  if (!note) return false;
  const content = embedImages(article(note.title, note.body), api.fileDataUrl);
  return copyRich(simple ? content : content.then((html) => page(note.title, html, pageCss)));
}

const localImages = (html: string) => html.replace(/src="venus:\/\/file\/([A-Za-z0-9-]+)"/g, (_, id: string) => `src="${api.fileUrl(id)}"`);

async function withDiagrams(html: string) {
  const box = document.createElement("div");
  box.innerHTML = html;
  const blocks = [...box.querySelectorAll("pre > code.language-mermaid")];
  if (!blocks.length) return html;
  const { default: mermaid } = await import("mermaid");
  mermaid.initialize({ startOnLoad: false, securityLevel: "strict", theme: "default", fontFamily: "inherit" });
  for (const [i, code] of blocks.entries()) {
    const id = `exportmmd${i}`;
    try {
      const { svg } = await mermaid.render(id, code.textContent ?? "");
      const figure = document.createElement("div");
      figure.className = "mermaid";
      figure.innerHTML = svg;
      code.parentElement!.replaceWith(figure);
    } catch {
      document.getElementById(`d${id}`)?.remove();
    }
  }
  return box.innerHTML;
}

export function exportMarkdown() {
  const note = current();
  if (!note) return false;
  return api.saveMarkdownFile(fileName(note.title, "md"), noteMarkdown(note.title, note.body));
}

export async function exportHtml() {
  const note = current();
  if (!note) return false;
  const content = await embedImages(await withDiagrams(article(note.title, note.body)), api.fileDataUrl);
  return api.saveTextFile(fileName(note.title, "html"), page(note.title, content, pageCss));
}

export async function printNote() {
  const note = current();
  if (!note) return false;
  document.querySelector(".print-root")?.remove();
  const root = document.createElement("div");
  root.className = "prev print-root";
  root.dataset.theme = "light";
  root.innerHTML = await withDiagrams(localImages(article(note.title, note.body)));
  document.body.append(root);
  await Promise.all([...root.querySelectorAll("img")].map((img) => img.decode().catch(() => undefined)));
  window.print();
}
