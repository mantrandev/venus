import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import Markdown, { defaultUrlTransform, type Components } from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import { imageAlt } from "./image";
import { fileIdFromUri, fileUri, noteIdFromUri, notebookIdFromUri } from "./notelink";

export const urlTransform = (url: string) => (noteIdFromUri(url) || notebookIdFromUri(url) || fileIdFromUri(url) ? url : defaultUrlTransform(url));

export const noteMarkdown = (title: string, body: string) => (title.trim() ? `# ${title.trim()}\n\n${body}` : body);

const img: Components["img"] = ({ node: _n, alt, ...props }) => {
  const size = imageAlt(alt ?? "");
  return createElement("img", { ...props, alt: size.alt, style: size.width ? { width: size.width } : undefined });
};

export function renderBody(markdown: string) {
  return renderToStaticMarkup(
    createElement(
      Markdown,
      { remarkPlugins: [remarkGfm, remarkMath], rehypePlugins: [[rehypeKatex, { output: "mathml" }], rehypeHighlight], urlTransform, components: { img } },
      markdown,
    ),
  ).replace(/^(?:<link rel="preload"[^>]*>)+/, "");
}

const imageSrc = /src="venus:\/\/file\/([A-Za-z0-9-]+)"/g;

export async function embedImages(html: string, dataUrl: (id: string) => Promise<string>) {
  const ids = new Set([...html.matchAll(imageSrc)].map((m) => m[1]));
  const urls = new Map(await Promise.all([...ids].map(async (id) => [id, await dataUrl(id).catch(() => fileUri(id))] as const)));
  return html.replace(imageSrc, (_, id: string) => `src="${urls.get(id)}"`);
}

const entities: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
const escapeHtml = (s: string) => s.replace(/[&<>"]/g, (c) => entities[c]);

export const article = (title: string, body: string) => (title.trim() ? `<h1>${escapeHtml(title.trim())}</h1>\n` : "") + renderBody(body);

export function page(title: string, content: string, css: string) {
  return [
    "<!doctype html>",
    '<html data-theme="light">',
    "<head>",
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${escapeHtml(title.trim() || "Untitled")}</title>`,
    `<style>${css}</style>`,
    "</head>",
    "<body>",
    `<main class="prev">${content}</main>`,
    "</body>",
    "</html>",
  ].join("\n");
}

export function fileName(title: string, ext: string) {
  const base = title
    .replace(/[\/\\:*?"<>|\u0000-\u001f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^\.+/, "")
    .slice(0, 120)
    .trim();
  return `${base || "Untitled"}.${ext}`;
}
