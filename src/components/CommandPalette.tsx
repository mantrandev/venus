import { useEffect, useMemo, useState } from "react";
import { api } from "../api";
import { commands, runCommand } from "../commands";
import { keyFor, ownedBy } from "../keymap";
import { applyTemplate, moveNotebook, moveToNotebook, openFromPalette, setPalette, setView, useStore } from "../store";
import type { Notebook, NoteSummary, Status } from "../types";
import { Icon, notebookIcon, type IconName } from "./icons";
import { Dot } from "./StatusMenu";

interface Item {
  key: string;
  label: string;
  status?: Status;
  icon?: IconName;
  keys?: string;
  run: () => unknown;
}

const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

function score(text: string, query: string) {
  const t = fold(text);
  let from = 0;
  let last = -2;
  let total = 0;
  for (const ch of fold(query).replace(/\s+/g, "")) {
    const j = t.indexOf(ch, from);
    if (j < 0) return -1;
    total += j === last + 1 ? 3 : j === 0 || t[j - 1] === " " ? 2 : 1;
    last = j;
    from = j + 1;
  }
  return total;
}

function rank<T>(items: T[], text: (x: T) => string, query: string) {
  return items
    .map((x) => ({ x, s: score(text(x), query) }))
    .filter((r) => r.s >= 0)
    .sort((a, b) => b.s - a.s)
    .map((r) => r.x);
}

const titled = Object.entries(commands).flatMap(([id, c]) => (c.title ? [{ id, title: c.title }] : []));

export function CommandPalette() {
  const mode = useStore((s) => s.palette);
  return mode ? <Palette key={mode} mode={mode} /> : null;
}

const labels = { all: "Command palette", move: "Move to notebook", template: "Choose template", "move-notebook": "Move notebook" };

function targets(notebooks: Notebook[], id: string): (Notebook | null)[] {
  const self = notebooks.find((nb) => nb.id === id);
  const below = (p: string): string[] => [p, ...notebooks.filter((nb) => nb.parentId === p).flatMap((nb) => below(nb.id))];
  const banned = new Set(below(id));
  const rest = notebooks.filter((nb) => !banned.has(nb.id) && nb.id !== self?.parentId);
  return self?.parentId ? [null, ...rest] : rest;
}

function Palette({ mode }: { mode: keyof typeof labels }) {
  const moveNb = mode === "move-notebook";
  const move = mode === "move" || moveNb;
  const pick = mode === "template";
  const [input, setQuery] = useState("");
  const [all, setAll] = useState<NoteSummary[]>([]);
  const [active, setActive] = useState(0);
  const notebooks = useStore((s) => s.notebooks);
  const moving = useStore((s) => s.movingNotebook);
  const tags = useStore((s) => s.tags);

  useEffect(() => {
    if (!move) api.listNotes(pick ? { template: true } : {}).then(setAll);
  }, [move, pick]);

  const prefix = move ? "@" : pick ? "" : /^[>@#]/.test(input) ? input[0] : "";
  const query = move ? input : input.slice(prefix.length);

  const notes: Item[] = useMemo(
    () =>
      prefix
        ? []
        : rank(all, (n) => n.title || "Untitled", query)
            .slice(0, pick ? undefined : 6)
            .map((n) => ({ key: n.id, label: n.title || "Untitled", status: n.status, run: () => (pick ? applyTemplate(n.id) : openFromPalette(n.id)) })),
    [all, query, prefix, pick],
  );
  const cmds: Item[] = useMemo(
    () =>
      pick || (prefix && prefix !== ">")
        ? []
        : rank(titled, (c) => c.title, query).map((c) => ({ key: c.id, label: c.title, keys: keyFor(c.id), run: () => runCommand(c.id) })),
    [query, prefix, pick],
  );
  const books: Item[] = useMemo(
    () =>
      moveNb
        ? rank(targets(notebooks, moving ?? ""), (nb) => nb?.name ?? "Top level", query).map((nb) => ({
            key: nb?.id ?? "",
            label: nb?.name ?? "Top level",
            icon: nb ? notebookIcon(nb) : "sidebar",
            run: () => moving && moveNotebook(moving, nb?.id ?? null),
          }))
        : prefix === "@"
        ? rank(notebooks, (nb) => nb.name, query).map((nb) => ({
            key: nb.id,
            label: nb.name,
            icon: notebookIcon(nb),
            run: () => (move ? moveToNotebook(nb.id) : setView({ notebookId: nb.id })),
          }))
        : [],
    [notebooks, query, prefix, move, moveNb, moving],
  );
  const tagItems: Item[] = useMemo(
    () =>
      prefix === "#" ? rank(tags, (t) => t.name, query).map((t) => ({ key: `#${t.name}`, label: `#${t.name}`, run: () => setView({ tag: t.name }) })) : [],
    [tags, query, prefix],
  );
  const items = [...notes, ...books, ...tagItems, ...cmds];

  useEffect(() => {
    document.querySelector(".pal .row.on")?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const run = (item: Item | undefined) => {
    if (!item) return;
    setPalette(null);
    item.run();
  };

  const row = (item: Item, i: number) => (
    <button
      key={item.key}
      className={i === active ? "row on" : "row"}
      role="option"
      aria-selected={i === active}
      tabIndex={-1}
      onMouseMove={() => setActive(i)}
      onClick={() => run(item)}
    >
      {item.status && <Dot status={item.status} />}
      {item.icon && <Icon name={item.icon} />}
      <span className="label">{item.label}</span>
      {item.keys ? <kbd>{item.keys}</kbd> : i === active && <kbd>↵</kbd>}
    </button>
  );

  return (
    <div className="scrim" onMouseDown={(e) => e.target === e.currentTarget && setPalette(null)}>
      <div className="pal" role="dialog" aria-modal="true" aria-label={labels[mode]}>
        <div className="pal-in">
          <Icon name="search" />
          <input
            autoFocus
            aria-label={moveNb ? "Move notebook" : move ? "Move to notebook" : pick ? "Choose template" : "Type a command or note title"}
            placeholder={moveNb ? "Move notebook into…" : move ? "Move to notebook…" : pick ? "Choose template…" : "Type a command or note title"}
            spellCheck={false}
            value={input}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={(e) => {
              const command = ownedBy(e, "palette");
              if (!command) return;
              e.preventDefault();
              const n = items.length || 1;
              if (command === "palette-next") setActive((active + 1) % n);
              if (command === "palette-prev") setActive((active + n - 1) % n);
              if (command === "palette-run") run(items[active]);
              if (command === "palette-close") setPalette(null);
            }}
          />
        </div>
        <div className="pal-list" role="listbox" aria-label="Results">
          {notes.length > 0 && <h6>{pick ? "Templates" : "Notes"}</h6>}
          {notes.map(row)}
          {books.length > 0 && <h6>Notebooks</h6>}
          {books.map((b, i) => row(b, notes.length + i))}
          {tagItems.length > 0 && <h6>Tags</h6>}
          {tagItems.map((t, i) => row(t, notes.length + books.length + i))}
          {cmds.length > 0 && <h6>Commands</h6>}
          {cmds.map((c, i) => row(c, notes.length + books.length + tagItems.length + i))}
          {items.length === 0 && <p className="empty">{pick && !all.length ? "No templates yet. Create one in Templates." : "No matches"}</p>}
        </div>
        <div className="pal-foot">
          <span>↑↓ move</span>
          <span>↵ {moveNb ? "move notebook" : move ? "move note" : pick ? "apply" : "open"}</span>
          <span>esc close</span>
          {mode === "all" && <span className="sp">&gt; commands · @ notebooks · # tags</span>}
        </div>
      </div>
    </div>
  );
}
