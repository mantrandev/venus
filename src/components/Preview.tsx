import { memo, useDeferredValue, useMemo } from "react";
import Markdown, { type Components } from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import "katex/dist/katex.min.css";
import { edit, useStore } from "../store";

const remarkPlugins = [remarkGfm, remarkMath];
const rehypePlugins = [rehypeKatex, rehypeHighlight];
const taskPattern = /^(\s*(?:[-*+]|\d+[.)])\s+\[)([ xX])\]/;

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
      a: ({ node: _n, ...props }) => <a {...props} target="_blank" rel="noreferrer" />,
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
      <Markdown remarkPlugins={remarkPlugins} rehypePlugins={rehypePlugins} components={components}>
        {source}
      </Markdown>
    ),
    [source, components],
  );

  return <div className="prev">{content}</div>;
});
