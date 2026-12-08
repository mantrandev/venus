import { syntaxTree } from "@codemirror/language";
import type { EditorState, TransactionSpec } from "@codemirror/state";
import TurndownService from "turndown";
import { gfm } from "turndown-plugin-gfm";
import { pasteLink } from "./markdown-commands";

const rich = /<(a|b|strong|i|em|ul|ol|li|code|table|tr|td|h1|h2|h3|h4|h5|h6|hr|img|del|s)[ >]/;
const codeNodes = new Set(["FencedCode", "CodeBlock", "InlineCode"]);

const turndown = new TurndownService({ headingStyle: "atx", codeBlockStyle: "fenced", bulletListMarker: "-", emDelimiter: "*", hr: "---" });
turndown.use(gfm);

function clean(html: string) {
  const body = /<body[^>]*>([\s\S]*?)<\/body>/.exec(html);
  return (body ? body[1] : html).replace(/<!--[\s\S]*?-->/g, "").replace(/ |&nbsp;/g, " ");
}

function tidyLists(md: string) {
  let fenced = false;
  return md
    .split("\n")
    .map((line) => {
      if (/^\s*(`{3,}|~{3,})/.test(line)) fenced = !fenced;
      return fenced ? line : line.replace(/^(\s*(?:[-*+]|\d+\.))\s{2,}/, "$1 ");
    })
    .join("\n");
}

function context(state: EditorState) {
  const pos = state.selection.main.from;
  let inCode = false;
  for (let n: ReturnType<ReturnType<typeof syntaxTree>["resolveInner"]> | null = syntaxTree(state).resolveInner(pos, -1); n; n = n.parent) {
    if (codeNodes.has(n.name)) inCode = true;
  }
  const name = syntaxTree(state).resolveInner(pos, -1).name;
  return { inCode, inProse: name === "Paragraph" || name === "Document" };
}

export function pastedImages(data: DataTransfer | null) {
  if (!data || (data.getData("text/plain") && data.getData("text/html"))) return [];
  return [...data.files].filter((f) => f.type.startsWith("image/"));
}

export function pasteSpec(state: EditorState, text: string, html: string): TransactionSpec | null {
  if (state.readOnly) return null;
  const { inCode, inProse } = context(state);
  if (!inCode) {
    const link = pasteLink(state, text);
    if (link) return link;
    if (inProse && html && rich.test(clean(html))) {
      const md = tidyLists(turndown.turndown(clean(html)).trim());
      if (md) return state.replaceSelection(md);
    }
  }
  return text.includes("\t") ? state.replaceSelection(text.replace(/\t/g, " ".repeat(state.tabSize))) : null;
}
