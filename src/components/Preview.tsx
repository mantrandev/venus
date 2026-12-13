import { memo, useDeferredValue, useMemo, useState, type ReactNode } from "react";
import Markdown, { type Components } from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import "katex/dist/katex.min.css";
import { urlTransform } from "../export";
import { api } from "../api";
import { imageAlt } from "../image";
import { fileIdFromUri, noteIdFromUri, notebookIdFromUri } from "../notelink";
import { edit, openNoteLink, openNotebookLink, useStore } from "../store";
import { Icon } from "./icons";
import { Mermaid } from "./Mermaid";

const remarkPlugins = [remarkGfm, remarkMath];
const rehypePlugins = [rehypeKatex, rehypeHighlight];
const taskPattern = /^(\s*(?:[-*+]|\d+[.)])\s+\[)([ xX])\]/;

interface HastNode {
  type: string;
  value?: string;
  tagName?: string;
  properties?: { className?: unknown };
  children?: HastNode[];
}

const textOf = (n: HastNode): string => n.value ?? n.children?.map(textOf).join("") ?? "";

function CodeBlock({ node, children }: { node?: HastNode; children?: ReactNode }) {
  const [copied, setCopied] = useState(false);
  const code = node?.children?.find((c) => c.tagName === "code");
  const classes = ([] as unknown[]).concat(code?.properties?.className ?? []).map(String);
  const lang = classes.find((c) => c.startsWith("language-"))?.slice(9) ?? "";
  const text = code ? textOf(code) : "";
  if (lang === "mermaid") return <Mermaid code={text} />;

  const copy = async () => {
    await navigator.clipboard.writeText(text.replace(/\n$/, ""));
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };

  return (
    <div className="codeblock">
      <div className="code-tools">
        {lang && <span className="code-lang">{lang}</span>}
        <button className="iconbtn" aria-label={copied ? "Copied" : "Copy code"} title={copied ? "Copied" : "Copy code"} onClick={copy}>
          <Icon name={copied ? "check" : "copy"} />
        </button>
      </div>
      <pre>{children}</pre>
    </div>
  );
}

function toggleTask(offset: number) {
  const body = useStore.getState().note?.body ?? "";
  const m = taskPattern.exec(body.slice(offset));
  if (!m) return;
  const at = offset + m[1].length;
  edit({ body: body.slice(0, at) + (m[2] === " " ? "x" : " ") + body.slice(at + 1) });
}

export const Preview = memo(function Preview({ body, readOnly }: { body: string; readOnly: boolean }) {
  const source = useDeferredValue(body);

  const components = useMemo<Components>(
    () => ({
      input: () => null,
      pre: ({ node, children }) => <CodeBlock node={node as HastNode | undefined}>{children}</CodeBlock>,
      a: ({ node: _n, href, ...props }) => {
        const id = href ? noteIdFromUri(href) : null;
        const notebookId = href ? notebookIdFromUri(href) : null;
        if (!id && !notebookId) return <a {...props} href={href} target="_blank" rel="noreferrer" />;
        return (
          <a
            {...props}
            href={href}
            onClick={(e) => {
              e.preventDefault();
              if (id) void openNoteLink(id);
              else if (notebookId) void openNotebookLink(notebookId);
            }}
          />
        );
      },
      img: ({ node: _n, src, alt, ...props }) => {
        const id = src ? fileIdFromUri(src) : null;
        const size = imageAlt(alt ?? "");
        return <img {...props} alt={size.alt} src={id ? api.fileUrl(id) : src} style={size.width ? { width: size.width } : undefined} />;
      },
      li: ({ node, className, children, ...props }) => {
        const offset = node?.position?.start.offset;
        if (!className?.includes("task-list-item") || offset === undefined) {
          return (
            <li className={className} {...props}>
              {children}
            </li>
          );
        }
        const done = taskPattern.exec(source.slice(offset))?.[2].toLowerCase() === "x";
        return (
          <li className={done ? "task done" : "task"}>
            <button
              className={done ? "box ok" : "box"}
              role="checkbox"
              aria-checked={done}
              aria-label="Toggle task"
              disabled={readOnly}
              onClick={() => toggleTask(offset)}
            />
            <div className="task-body">{children}</div>
          </li>
        );
      },
    }),
    [source, readOnly],
  );

  const content = useMemo(
    () => (
      <Markdown remarkPlugins={remarkPlugins} rehypePlugins={rehypePlugins} components={components} urlTransform={urlTransform}>
        {source}
      </Markdown>
    ),
    [source, components],
  );

  return <div className="prev">{content}</div>;
});
