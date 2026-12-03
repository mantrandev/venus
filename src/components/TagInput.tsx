import { useState } from "react";
import { ownedBy } from "../keymap";
import { setTags, useStore } from "../store";

const toBody = () => document.querySelector<HTMLElement>(".cm-content")?.focus();

export function TagInput({ tags, disabled }: { tags: string[]; disabled: boolean }) {
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");
  const [active, setActive] = useState(-1);
  const known = useStore((s) => s.tags);

  const query = draft.trim().replace(/^#/, "").toLowerCase();
  const suggestions = query ? known.map((t) => t.name).filter((name) => !tags.includes(name) && name.toLowerCase().includes(query) && name.toLowerCase() !== query).slice(0, 6) : [];

  const add = (value: string) => {
    const tag = value.trim().replace(/^#/, "");
    setDraft("");
    setActive(-1);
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
          <span className="tag-field">
            <input
              className="tag tag-input"
              autoFocus
              role="combobox"
              aria-label="New tag"
              aria-expanded={suggestions.length > 0}
              aria-controls="tag-suggestions"
              aria-autocomplete="list"
              placeholder="tag"
              size={Math.max(draft.length, 3)}
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value);
                setActive(-1);
              }}
              onKeyDown={(e) => {
                const command = ownedBy(e, "tags");
                if (!command) return;
                if (command === "tag-next" || command === "tag-prev") {
                  if (!suggestions.length) return;
                  e.preventDefault();
                  const step = command === "tag-next" ? 1 : -1;
                  setActive((active + step + suggestions.length + (active < 0 && step < 0 ? 1 : 0)) % suggestions.length);
                }
                if (command === "tag-add") {
                  e.preventDefault();
                  if (!draft.trim() && e.key !== ",") toBody();
                  else add(suggestions[active] ?? draft);
                }
                if (command === "tag-to-body") {
                  e.preventDefault();
                  toBody();
                }
                if (command === "tag-leave") {
                  setDraft("");
                  setAdding(false);
                }
                if (command === "tag-remove-last" && !draft && tags.length) setTags(tags.slice(0, -1));
              }}
              onBlur={() => {
                add(draft);
                setAdding(false);
              }}
            />
            {suggestions.length > 0 && (
              <div className="menu" id="tag-suggestions" role="listbox">
                {suggestions.map((name, i) => (
                  <button key={name} role="option" aria-selected={i === active} className={i === active ? "row on" : "row"} onMouseDown={(e) => e.preventDefault()} onClick={() => add(name)}>
                    {name}
                  </button>
                ))}
              </div>
            )}
          </span>
        ) : (
          <button className="tag add" onClick={() => setAdding(true)}>
            + tag
          </button>
        ))}
    </div>
  );
}
