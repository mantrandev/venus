import { useMemo } from "react";
import { useStore } from "../store";

const saveLabel = { saved: "Saved", saving: "Saving…", error: "Not saved" };

export function StatusBar({ body }: { body: string }) {
  const cursor = useStore((s) => s.cursor);
  const saveState = useStore((s) => s.saveState);
  const words = useMemo(() => body.match(/\S*[\p{L}\p{N}]\S*/gu)?.length ?? 0, [body]);
  return (
    <div className="statusbar">
      <span>
        Ln {cursor.line}, Col {cursor.col}
      </span>
      <span>
        {words} {words === 1 ? "word" : "words"}
      </span>
      <span className="sp">Markdown</span>
      <span aria-live="polite">{saveLabel[saveState]}</span>
    </div>
  );
}
