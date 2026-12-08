import { autocompletion, type Completion, type CompletionContext, type CompletionResult } from "@codemirror/autocomplete";
import { syntaxTree } from "@codemirror/language";
import type { EditorState, StateCommand, TransactionSpec } from "@codemirror/state";
import { editorCommands } from "./markdown-commands";
import { insertTable } from "./table";

interface Item {
  label: string;
  detail: string;
  command: StateCommand;
}

export const slashItems: Item[] = [
  { label: "Heading 1", detail: "#", command: editorCommands["heading-1"] },
  { label: "Heading 2", detail: "##", command: editorCommands["heading-2"] },
  { label: "Heading 3", detail: "###", command: editorCommands["heading-3"] },
  { label: "Heading 4", detail: "####", command: editorCommands["heading-4"] },
  { label: "Bulleted list", detail: "-", command: editorCommands["bullet-list"] },
  { label: "Numbered list", detail: "1.", command: editorCommands["numbered-list"] },
  { label: "Task list", detail: "- [ ]", command: editorCommands["task-list"] },
  { label: "Blockquote", detail: ">", command: editorCommands.blockquote },
  { label: "Code block", detail: "```", command: editorCommands["code-block"] },
  { label: "Table", detail: "| --- |", command: insertTable },
  { label: "Horizontal rule", detail: "---", command: editorCommands["horizontal-rule"] },
  { label: "Link", detail: "[]()", command: editorCommands["insert-link"] },
];

export function slashSpec(state: EditorState, from: number, to: number, command: StateCommand): TransactionSpec {
  const cleared = state.update({ changes: { from, to } });
  let spec: TransactionSpec = { changes: cleared.changes };
  command({
    state: cleared.state,
    dispatch: (tr) => {
      spec = { changes: cleared.changes.compose(tr.changes), selection: tr.newSelection };
    },
  });
  return { ...spec, scrollIntoView: true, userEvent: "input.complete" };
}

const options: Completion[] = slashItems.map((item) => ({
  label: item.label,
  detail: item.detail,
  section: "Basic formatting",
  apply: (view, _completion, from, to) => view.dispatch(slashSpec(view.state, from - 1, to, item.command)),
}));

function inCode(state: EditorState, pos: number) {
  for (let n: ReturnType<ReturnType<typeof syntaxTree>["resolveInner"]> | null = syntaxTree(state).resolveInner(pos, -1); n; n = n.parent) {
    if (n.name === "FencedCode" || n.name === "CodeBlock") return true;
  }
  return false;
}

export function slashSource(context: CompletionContext): CompletionResult | null {
  const { state, pos } = context;
  const line = state.doc.lineAt(pos);
  if (state.readOnly || pos !== line.to || !/^\/[\w-]*$/.test(line.text) || inCode(state, pos)) return null;
  return { from: line.from + 1, options, validFor: /^[\w-]*$/ };
}

export const slashMenu = autocompletion({ override: [slashSource], defaultKeymap: false, icons: false });
