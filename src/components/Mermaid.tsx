import { useEffect, useId, useState } from "react";
import { useStore } from "../store";

export function Mermaid({ code }: { code: string }) {
  const theme = useStore((s) => s.theme);
  const id = `mmd${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const [out, setOut] = useState<{ svg?: string; error?: string }>({});

  useEffect(() => {
    let live = true;
    import("mermaid")
      .then(async ({ default: mermaid }) => {
        mermaid.initialize({ startOnLoad: false, securityLevel: "strict", theme: theme === "dark" ? "dark" : "default", fontFamily: "inherit" });
        const { svg } = await mermaid.render(id, code);
        if (live) setOut({ svg });
      })
      .catch((e) => {
        document.getElementById(`d${id}`)?.remove();
        if (live) setOut({ error: e instanceof Error ? e.message : String(e) });
      });
    return () => {
      live = false;
    };
  }, [code, theme, id]);

  if (out.error) {
    return (
      <div className="mermaid-error">
        <p>{out.error}</p>
        <pre>
          <code>{code}</code>
        </pre>
      </div>
    );
  }
  return <div className="mermaid" role="img" aria-label="Diagram" dangerouslySetInnerHTML={{ __html: out.svg ?? "" }} />;
}
