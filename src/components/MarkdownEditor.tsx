import { useEffect, useLayoutEffect, useRef } from "react";
import { closeBrackets, closeBracketsKeymap } from "@codemirror/autocomplete";
import { defaultKeymap, history } from "@codemirror/commands";
import { markdown, markdownLanguage } from "@codemirror/lang-markdown";
import { bracketMatching, HighlightStyle, indentOnInput, syntaxHighlighting } from "@codemirror/language";
import { languages } from "@codemirror/language-data";
import { search } from "@codemirror/search";
import { Compartment, EditorState, Prec, type StateEffect } from "@codemirror/state";
import { drawSelection, EditorView, keymap } from "@codemirror/view";
import { tags as t } from "@lezer/highlight";
import { runEditorKey } from "../commands";
import { codeBlocks } from "../editor/codeblock";
import { typingEmphasis } from "../editor/emphasis";
import { imageTooltip, imageWidgets, insertImages } from "../editor/image";
import { linkTooltip } from "../editor/link";
import { slashMenu } from "../editor/slash";
import { pastedImages, pasteSpec } from "../editor/paste";
import { edit, useStore } from "../store";

const theme = EditorView.theme({
  "&": { height: "100%", color: "var(--text-2)", backgroundColor: "transparent", fontSize: "var(--editor-font)" },
  "&.cm-focused": { outline: "none" },
  ".cm-scroller": { fontFamily: "var(--font-mono)", lineHeight: "1.75", padding: "var(--space-4) var(--ed-inset) var(--space-8)" },
  ".cm-content": { padding: "0", caretColor: "var(--accent)" },
  ".cm-line": { padding: "0" },
  "&.cm-focused .cm-matchingBracket": { backgroundColor: "var(--accent-soft)", color: "var(--text)" },
  "&.cm-focused .cm-nonmatchingBracket": { backgroundColor: "transparent", color: "var(--danger)" },
  ".cm-codeblock": {
    position: "relative",
    padding: "0 var(--space-5)",
    backgroundColor: "color-mix(in srgb, var(--text) 5%, transparent)",
    boxShadow: "inset 1px 0 0 var(--border), inset -1px 0 0 var(--border)",
  },
  ".cm-codeblock-begin": {
    paddingTop: "var(--space-4)",
    borderTopLeftRadius: "var(--radius-m)",
    borderTopRightRadius: "var(--radius-m)",
    boxShadow: "inset 1px 0 0 var(--border), inset -1px 0 0 var(--border), inset 0 1px 0 var(--border)",
  },
  ".cm-codeblock-end": {
    paddingBottom: "var(--space-3)",
    borderBottomLeftRadius: "var(--radius-m)",
    borderBottomRightRadius: "var(--radius-m)",
    boxShadow: "inset 1px 0 0 var(--border), inset -1px 0 0 var(--border), inset 0 -1px 0 var(--border)",
  },
  ".cm-codeblock-begin.cm-codeblock-end": { boxShadow: "inset 0 0 0 1px var(--border)" },
  ".cm-codeblock-copy": {
    position: "absolute",
    top: "var(--space-3)",
    right: "var(--space-3)",
    width: "var(--control-xs)",
    height: "var(--control-xs)",
    display: "grid",
    placeItems: "center",
    borderRadius: "var(--radius-s)",
    backgroundColor: "var(--bg-raised)",
    color: "var(--text-3)",
    cursor: "pointer",
  },
  ".cm-codeblock-copy:hover": { color: "var(--text)" },
  ".cm-codeblock-copy .ico": { width: "var(--icon-s)", height: "var(--icon-s)" },
  ".cm-cursor, .cm-dropCursor": { borderLeft: "2px solid var(--accent)" },
  "&.cm-editor.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, &.cm-editor .cm-selectionBackground": {
    background: "var(--bg-selected)",
  },
  ".cm-panels": { backgroundColor: "var(--bg-editor)", color: "var(--text-2)", fontFamily: "var(--font-ui)", fontSize: "var(--text-s)" },
  ".cm-panels.cm-panels-top": { borderBottom: "1px solid var(--border)" },
  ".cm-panels.cm-panels-bottom": { borderTop: "1px solid var(--border)" },
  ".cm-panel.cm-search, .cm-panel.cm-dialog": { padding: "8px 44px 6px 16px", position: "relative" },
  ".cm-panel.cm-search input, .cm-panel.cm-search button, .cm-panel.cm-search label": { margin: "0 6px 4px 0", verticalAlign: "middle" },
  ".cm-textfield": {
    height: "26px",
    width: "160px",
    padding: "0 9px",
    border: "none",
    borderRadius: "var(--radius-m)",
    backgroundColor: "var(--bg-hover)",
    color: "var(--text)",
    font: "var(--text-m) var(--font-ui)",
  },
  ".cm-textfield:focus": { outline: "none", boxShadow: "inset 0 0 0 1px var(--accent)" },
  ".cm-textfield::placeholder": { color: "var(--text-3)" },
  ".cm-button, .cm-button:active": {
    height: "24px",
    padding: "0 9px",
    border: "none",
    borderRadius: "var(--radius-s)",
    backgroundColor: "var(--bg-hover)",
    backgroundImage: "none",
    color: "var(--text-2)",
    font: "var(--text-s) var(--font-ui)",
    cursor: "pointer",
  },
  ".cm-button:hover": { backgroundColor: "var(--bg-selected)", color: "var(--text)" },
  ".cm-button:focus-visible, .cm-panel button[name=close]:focus-visible, .cm-dialog-close:focus-visible": {
    outline: "2px solid var(--accent)",
    outlineOffset: "-2px",
  },
  ".cm-panel.cm-search label": { display: "inline-flex", alignItems: "center", gap: "5px", fontSize: "var(--text-s)", color: "var(--text-3)", cursor: "pointer" },
  ".cm-panel.cm-search label:hover": { color: "var(--text-2)" },
  ".cm-panel.cm-search input[type=checkbox]": { margin: "0", accentColor: "var(--accent)", cursor: "pointer" },
  ".cm-panel.cm-search button[name=close], .cm-dialog-close": {
    position: "absolute",
    top: "9px",
    right: "12px",
    width: "22px",
    height: "22px",
    margin: "0",
    padding: "0",
    border: "none",
    borderRadius: "var(--radius-s)",
    backgroundColor: "transparent",
    color: "var(--text-3)",
    font: "16px/22px var(--font-ui)",
    textAlign: "center",
    cursor: "pointer",
  },
  ".cm-panel.cm-search button[name=close]:hover, .cm-dialog-close:hover": { backgroundColor: "var(--bg-hover)", color: "var(--text)" },
  ".cm-dialog label": { color: "var(--text-3)", fontSize: "var(--text-s)", marginRight: "6px" },
  ".cm-dialog .cm-textfield": { width: "90px", marginLeft: "6px" },
  ".cm-tooltip": { border: "none", backgroundColor: "transparent" },
  ".cm-tooltip.cm-tooltip-autocomplete": {
    padding: "var(--space-2)",
    border: "1px solid var(--border)",
    borderRadius: "var(--radius-m)",
    backgroundColor: "var(--bg-raised)",
    boxShadow: "var(--shadow)",
  },
  ".cm-tooltip.cm-tooltip-autocomplete > ul": { minWidth: "228px", maxHeight: "50vh", fontFamily: "var(--font-ui)", fontSize: "var(--text-m)" },
  ".cm-tooltip.cm-tooltip-autocomplete > ul > completion-section": {
    display: "block",
    padding: "var(--space-2) var(--space-5)",
    border: "none",
    fontSize: "var(--text-xs)",
    fontWeight: "600",
    color: "var(--text-3)",
    opacity: "1",
  },
  ".cm-tooltip.cm-tooltip-autocomplete > ul > li": {
    display: "flex",
    alignItems: "center",
    gap: "var(--space-6)",
    height: "var(--control-s)",
    padding: "0 var(--space-5)",
    borderRadius: "var(--radius-s)",
    color: "var(--text-2)",
    cursor: "pointer",
  },
  ".cm-tooltip.cm-tooltip-autocomplete > ul > li[aria-selected]": { backgroundColor: "var(--bg-selected)", color: "var(--text)" },
  ".cm-completionMatchedText": { textDecoration: "none", color: "var(--accent)" },
  ".cm-completionDetail": { marginLeft: "auto", fontFamily: "var(--font-mono)", fontSize: "var(--text-s)", fontStyle: "normal", color: "var(--text-3)" },
  ".cm-image-tip": {
    display: "flex",
    alignItems: "center",
    gap: "var(--space-1)",
    padding: "var(--space-1) var(--space-1) var(--space-1) var(--space-5)",
    border: "1px solid var(--border)",
    borderRadius: "var(--radius-full)",
    backgroundColor: "var(--bg-raised)",
    color: "var(--text-3)",
    font: "var(--text-s) var(--font-ui)",
    whiteSpace: "nowrap",
  },
  ".cm-image-tip button": {
    display: "grid",
    placeItems: "center",
    width: "var(--control-s)",
    height: "var(--control-xs)",
    borderRadius: "var(--radius-full)",
    color: "var(--text-3)",
    cursor: "pointer",
  },
  ".cm-image-tip button:first-of-type": { marginLeft: "var(--space-3)" },
  ".cm-image-tip .ico": { width: "var(--icon-m)", height: "var(--icon-m)" },
  ".cm-image-tip button:hover": { backgroundColor: "var(--bg-hover)", color: "var(--text)" },
  ".cm-image-tip button[aria-pressed=true]": { backgroundColor: "var(--bg-selected)", color: "var(--text)" },
  ".cm-image": { padding: "var(--space-3) 0" },
  ".cm-image img": { display: "block", maxWidth: "100%", borderRadius: "var(--radius-s)" },
  ".cm-link-tip": {
    padding: "var(--space-1) var(--space-4)",
    border: "1px solid var(--border)",
    borderRadius: "var(--radius-full)",
    backgroundColor: "var(--bg-raised)",
    color: "var(--syn-fn)",
    font: "var(--text-s) var(--font-ui)",
    whiteSpace: "nowrap",
    cursor: "pointer",
  },
  "& .cm-searchMatch": { backgroundColor: "var(--accent-soft)", borderRadius: "2px" },
  "& .cm-searchMatch.cm-searchMatch-selected": { backgroundColor: "var(--accent)", color: "var(--accent-text)" },
});

const phrases = EditorState.phrases.of({
  next: "Next",
  previous: "Previous",
  all: "All",
  "match case": "Match case",
  regexp: "Regex",
  "by word": "By word",
  replace: "Replace",
  "replace all": "Replace all",
  go: "Go",
});

const highlight = HighlightStyle.define([
  { tag: t.heading, color: "var(--md-head)", fontWeight: "600" },
  { tag: [t.processingInstruction, t.atom, t.labelName, t.contentSeparator, t.quote], color: "var(--md-mark)" },
  { tag: t.emphasis, fontStyle: "italic" },
  { tag: t.strong, fontWeight: "600" },
  { tag: t.strikethrough, textDecoration: "line-through" },
  { tag: [t.link, t.url], color: "var(--syn-fn)" },
  { tag: [t.keyword, t.standard(t.typeName), t.bool, t.null, t.self, t.modifier], color: "var(--syn-key)" },
  { tag: [t.string, t.regexp, t.special(t.string)], color: "var(--syn-str)" },
  { tag: [t.function(t.variableName), t.function(t.propertyName)], color: "var(--syn-fn)" },
  { tag: t.comment, color: "var(--syn-com)" },
]);

const editable = new Compartment();
const readOnlyExt = (readOnly: boolean) => [EditorState.readOnly.of(readOnly), EditorView.editable.of(!readOnly)];

let parked: { noteId: string; doc: string; anchor: number; head: number; scroll: StateEffect<unknown>; focused: boolean } | null = null;

export function MarkdownEditor({ noteId, value, readOnly }: { noteId: string; value: string; readOnly: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const emitted = useRef(value);

  useLayoutEffect(() => {
    emitted.current = value;
    const back = parked?.noteId === noteId ? parked : null;
    parked = null;
    const v = new EditorView({
      parent: host.current!,
      scrollTo: back?.doc === value ? back.scroll : undefined,
      state: EditorState.create({
        doc: value,
        selection: back ? { anchor: Math.min(back.anchor, value.length), head: Math.min(back.head, value.length) } : undefined,
        extensions: [
          history(),
          drawSelection(),
          EditorState.allowMultipleSelections.of(true),
          Prec.highest(keymap.of([{ any: runEditorKey, scope: "editor search-panel" }])),
          keymap.of(defaultKeymap.filter((b) => b.key !== "Mod-/")),
          search({ top: true }),
          phrases,
          EditorView.domEventHandlers({
            paste(e, view) {
              const images = view.state.readOnly ? [] : pastedImages(e.clipboardData);
              if (images.length) {
                e.preventDefault();
                insertImages(view, images).catch(console.error);
                return true;
              }
              const spec = pasteSpec(view.state, e.clipboardData?.getData("text/plain") ?? "", e.clipboardData?.getData("text/html") ?? "");
              if (!spec) return false;
              view.dispatch({ ...spec, userEvent: "input.paste", scrollIntoView: true });
              e.preventDefault();
              return true;
            },
            drop(e, view) {
              const images = view.state.readOnly ? [] : pastedImages(e.dataTransfer);
              if (!images.length) return false;
              e.preventDefault();
              insertImages(view, images, view.posAtCoords({ x: e.clientX, y: e.clientY }) ?? undefined).catch(console.error);
              return true;
            },
          }),
          markdown({ base: markdownLanguage, codeLanguages: languages, pasteURLAsLink: false }),
          EditorState.tabSize.of(2),
          syntaxHighlighting(highlight),
          typingEmphasis(highlight),
          codeBlocks,
          linkTooltip,
          imageWidgets,
          imageTooltip,
          slashMenu,
          EditorView.scrollMargins.of(() => ({ top: 24, bottom: 24 })),
          indentOnInput(),
          closeBrackets(),
          markdownLanguage.data.of({ closeBrackets: { brackets: ["(", "[", "{", "'", '"', "`"] } }),
          Prec.high(keymap.of(closeBracketsKeymap)),
          bracketMatching(),
          EditorView.lineWrapping,
          EditorView.contentAttributes.of({ "aria-label": "Note body" }),
          editable.of(readOnlyExt(readOnly)),
          theme,
          EditorView.updateListener.of((u) => {
            if (u.docChanged) {
              emitted.current = u.state.doc.toString();
              edit({ body: emitted.current });
            }
            if (u.docChanged || u.selectionSet) {
              const head = u.state.selection.main.head;
              const line = u.state.doc.lineAt(head);
              useStore.setState({ cursor: { line: line.number, col: head - line.from + 1 } });
            }
          }),
        ],
      }),
    });
    view.current = v;
    if (back?.focused) v.focus();
    return () => {
      const { anchor, head } = v.state.selection.main;
      parked = { noteId, doc: v.state.doc.toString(), anchor, head, scroll: v.scrollSnapshot(), focused: v.hasFocus };
      v.destroy();
      view.current = null;
    };
  }, [noteId]);

  useEffect(() => {
    view.current?.dispatch({ effects: editable.reconfigure(readOnlyExt(readOnly)) });
  }, [readOnly]);

  useEffect(() => {
    const v = view.current;
    if (!v || value === emitted.current) return;
    const old = v.state.doc.toString();
    let from = 0;
    while (from < old.length && from < value.length && old[from] === value[from]) from++;
    let end = 0;
    while (end < old.length - from && end < value.length - from && old[old.length - 1 - end] === value[value.length - 1 - end]) end++;
    emitted.current = value;
    v.dispatch({ changes: { from, to: old.length - end, insert: value.slice(from, value.length - end) } });
  }, [value]);

  return <div className="src" ref={host} />;
}
