import { useEffect, useRef, useState } from "react";
import { setSort, useStore, type Sort, type SortDir } from "../store";

const fields: [Sort, string][] = [
  ["updated", "Date Updated"],
  ["created", "Date Created"],
  ["title", "Title"],
  ["manual", "Custom order"],
];

const byDate: [SortDir, string][] = [
  ["desc", "New → Old"],
  ["asc", "Old → New"],
];

const directions: Record<Sort, [SortDir, string][]> = {
  updated: byDate,
  created: byDate,
  title: [
    ["asc", "A → Z"],
    ["desc", "Z → A"],
  ],
  manual: [],
};

export function SortMenu() {
  const sort = useStore((s) => s.sort);
  const sortDir = useStore((s) => s.sortDir);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const label = fields.find(([key]) => key === sort)![1];
  const arrow = sort === "manual" ? "" : sortDir === "asc" ? " ↑" : " ↓";

  useEffect(() => {
    if (!open) return;
    ref.current?.querySelector<HTMLElement>("[aria-checked=true]")?.focus();
    const away = (e: Event) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", away);
    return () => document.removeEventListener("mousedown", away);
  }, [open]);

  const pick = (key: Sort, dir: SortDir) => {
    setOpen(false);
    button.current?.focus();
    setSort(key, dir);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open) return;
    if (e.key === "Escape") {
      setOpen(false);
      button.current?.focus();
    }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const items = [...ref.current!.querySelectorAll<HTMLElement>("[role=menuitemradio]")];
    const i = items.indexOf(document.activeElement as HTMLElement) + (e.key === "ArrowDown" ? 1 : -1);
    items[(i + items.length) % items.length]?.focus();
  };

  const item = (text: string, checked: boolean, run: () => void) => (
    <button key={text} role="menuitemradio" aria-checked={checked} className="row" onClick={run}>
      {text}
    </button>
  );

  return (
    <div className="sort-menu" ref={ref} onKeyDown={onKeyDown}>
      <button ref={button} className="pill" aria-haspopup="menu" aria-expanded={open} aria-label={`Sort notes: ${label}`} title="Sort" onClick={() => setOpen(!open)}>
        {label + arrow}
      </button>
      {open && (
        <div className="menu" role="menu">
          <div className="menu-group">
            <h6>Sort by</h6>
            {fields.map(([key, text]) => item(text, key === sort, () => pick(key, key === sort ? sortDir : (directions[key][0]?.[0] ?? "asc"))))}
          </div>
          {directions[sort].length > 0 && (
            <div className="menu-group">{directions[sort].map(([dir, text]) => item(text, dir === sortDir, () => pick(sort, dir)))}</div>
          )}
        </div>
      )}
    </div>
  );
}
