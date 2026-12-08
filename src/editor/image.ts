import { syntaxTree } from "@codemirror/language";
import { StateField, type EditorState, type Range } from "@codemirror/state";
import { Decoration, EditorView, WidgetType, showTooltip, type DecorationSet, type Tooltip } from "@codemirror/view";
import { api } from "../api";
import { imageAlt, imageSizes, withImageWidth } from "../image";
import { fileIdFromUri, fileUri } from "../notelink";

type Node = ReturnType<ReturnType<typeof syntaxTree>["resolveInner"]>;

const altOf = (state: EditorState, node: { from: number; to: number }) => /^!\[(.*?)\]/.exec(state.sliceDoc(node.from, node.to))?.[1];

const frame = (size: number, extra = "") =>
  `<svg class="ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="${8 - size / 2}" y="${8 - size / 2}" width="${size}" height="${size}" rx="${Math.min(2.5, size / 3)}"/>${extra}</svg>`;

const sizeIcons: Record<string, string> = {
  Auto: frame(12, '<rect x="2" y="8" width="6" height="6" rx="1.5"/>'),
  Small: frame(4),
  Half: frame(8),
  Full: frame(12),
};

export async function insertImages(view: EditorView, images: File[], at?: number) {
  const ids = await Promise.all(images.map((image) => api.saveFile(image)));
  if (!view.dom.isConnected) return;
  const main = view.state.selection.main;
  const from = Math.min(at ?? main.from, view.state.doc.length);
  const insert = ids.map((id) => `![clipboard](${fileUri(id)})`).join("\n");
  view.dispatch({
    changes: { from, to: at === undefined ? main.to : from, insert },
    selection: { anchor: from + insert.length },
    userEvent: "input.paste",
    scrollIntoView: true,
  });
  view.focus();
}

function imageAt(state: EditorState) {
  const head = state.selection.main.head;
  for (const side of [-1, 1] as const) {
    for (let n: Node | null = syntaxTree(state).resolveInner(head, side); n; n = n.parent) {
      const alt = n.name === "Image" ? altOf(state, n) : undefined;
      if (alt !== undefined) return { from: n.from, alt };
    }
  }
  return null;
}

export const setImageWidth = (width: string | null) => (view: EditorView) => {
  const image = view.state.readOnly ? null : imageAt(view.state);
  if (!image) return false;
  const from = image.from + 2;
  view.dispatch({ changes: { from, to: from + image.alt.length, insert: withImageWidth(image.alt, width) }, userEvent: "input" });
  return true;
};

type ImageTip = Tooltip & { key: string };

function tip(state: EditorState, prev: ImageTip | null): ImageTip | null {
  const image = state.selection.main.empty && !state.readOnly ? imageAt(state) : null;
  if (!image) return null;
  const key = `${image.from}:${image.alt}`;
  if (prev?.key === key) return prev;
  const current = imageAlt(image.alt).width;
  return {
    key,
    pos: image.from,
    above: true,
    create(view) {
      const dom = document.createElement("div");
      dom.className = "cm-image-tip";
      dom.append("Image Size");
      for (const [label, width] of imageSizes) {
        const button = document.createElement("button");
        button.innerHTML = sizeIcons[label];
        button.title = width ? `${label} (${width})` : label;
        button.setAttribute("aria-label", button.title);
        button.setAttribute("aria-pressed", String(width === current));
        button.onmousedown = (e) => {
          e.preventDefault();
          setImageWidth(width)(view);
        };
        dom.append(button);
      }
      return { dom };
    },
  };
}

export const imageTooltip = StateField.define<ImageTip | null>({
  create: (state) => tip(state, null),
  update: (value, tr) => (tr.docChanged || tr.selection ? tip(tr.state, value) : value),
  provide: (f) => showTooltip.from(f),
});

class ImageWidget extends WidgetType {
  constructor(
    readonly src: string,
    readonly width: string | null,
  ) {
    super();
  }

  eq(other: ImageWidget) {
    return other.src === this.src && other.width === this.width;
  }

  toDOM(view: EditorView) {
    const box = document.createElement("div");
    box.className = "cm-image";
    const img = document.createElement("img");
    img.src = this.src;
    if (this.width) img.style.width = this.width;
    img.onload = () => view.requestMeasure();
    box.append(img);
    return box;
  }
}

function build(state: EditorState) {
  const out: Range<Decoration>[] = [];
  syntaxTree(state).iterate({
    enter: (node) => {
      const url = node.name === "Image" ? node.node.getChild("URL") : null;
      const alt = url ? altOf(state, node) : undefined;
      if (!url || alt === undefined) return;
      const href = state.sliceDoc(url.from, url.to);
      const id = fileIdFromUri(href);
      const src = id ? api.fileUrl(id) : /^https?:\/\//.test(href) ? href : "";
      if (!src) return;
      const widget = new ImageWidget(src, imageAlt(alt).width);
      out.push(Decoration.widget({ widget, block: true, side: 1 }).range(state.doc.lineAt(node.to).to));
    },
  });
  return Decoration.set(out, true);
}

export const imageWidgets = StateField.define<DecorationSet>({
  create: build,
  update: (value, tr) => (tr.docChanged || syntaxTree(tr.startState) !== syntaxTree(tr.state) ? build(tr.state) : value),
  provide: (f) => EditorView.decorations.from(f),
});
