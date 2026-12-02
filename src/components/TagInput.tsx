import { useState } from "react";
import { ownedBy } from "../keymap";
import { setTags } from "../store";

export function TagInput({ tags, disabled }: { tags: string[]; disabled: boolean }) {
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");

  const commit = () => {
    const tag = draft.trim().replace(/^#/, "");
    setDraft("");
    if (tag && !tags.includes(tag)) setTags([...tags, tag]);
  };

  return (
    <div className="ed-tags">
      {tags.map((tag) => (
        <span key={tag} className="tag">
          {tag}
          {!disabled && (
            <button className="tag-x" aria-label={`Remove tag ${tag}`} onClick={() => setTags(tags.filter((x) => x !== tag))}>
              ×
            </button>
          )}
        </span>
      ))}
      {!disabled &&
        (adding ? (
          <input
            className="tag tag-input"
            autoFocus
            aria-label="New tag"
            placeholder="tag"
            size={Math.max(draft.length, 3)}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              const command = ownedBy(e, "tags");
              if (command === "tag-add") {
                e.preventDefault();
                commit();
              }
              if (command === "tag-leave") {
                setDraft("");
                setAdding(false);
              }
              if (command === "tag-remove-last" && !draft && tags.length) setTags(tags.slice(0, -1));
            }}
            onBlur={() => {
              commit();
              setAdding(false);
            }}
          />
        ) : (
          <button className="tag add" onClick={() => setAdding(true)}>
            + tag
          </button>
        ))}
    </div>
  );
}
