import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { keyFor } from "../keymap";
import {
  deleteNotebook,
  setNotebookDraft,
  setNotebookIcon,
  setNotebookPopup,
  startMoveNotebook,
  useStore,
} from "../store";
import { Icon, notebookIcon, notebookIcons, type IconName } from "./icons";

type Item = { label: string; run: () => unknown; keys?: string; danger?: boolean };

const cols = 7;

export function IconGrid({ current, onPick, onCancel }: { current: IconName; onPick: (icon: IconName) => void; onCancel: () => void }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    ref.current?.querySelector<HTMLElement>("[aria-checked=true]")?.focus();
  }, []);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      return onCancel();
    }
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }[e.key];
    if (!step) return;
    e.preventDefault();
    const all = [...(ref.current?.querySelectorAll<HTMLElement>(".icon-cell") ?? [])];
    const i = all.indexOf(document.activeElement as HTMLElement);
    all[Math.min(Math.max(i + step, 0), all.length - 1)]?.focus();
  };

  return (
    <div ref={ref} className="icon-grid" onKeyDown={onKeyDown}>
      {notebookIcons.map((icon) => (
        <button
          key={icon}
          type="button"
          role="menuitemradio"
          aria-checked={icon === current}
          aria-label={icon}
          title={icon}
          className={icon === current ? "icon-cell on" : "icon-cell"}
          onClick={() => onPick(icon)}
        >
          <Icon name={icon} />
        </button>
      ))}
    </div>
  );
}

function close(id: string, refocus: boolean) {
  setNotebookPopup(null);
  if (refocus) document.querySelector<HTMLElement>(`[data-notebook="${CSS.escape(id)}"]`)?.focus();
}

export function NotebookPopup() {
  const popup = useStore((s) => s.notebookPopup);
  const nb = useStore((s) => s.notebooks.find((n) => n.id === s.notebookPopup?.id));
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: 0, top: 0 });

  useLayoutEffect(() => {
    if (!popup || !ref.current) return;
    const { width, height } = ref.current.getBoundingClientRect();
    setPos({
      left: Math.max(4, Math.min(popup.x, window.innerWidth - width - 8)),
      top: Math.max(4, Math.min(popup.y, window.innerHeight - height - 8)),
    });
  }, [popup]);

  useEffect(() => {
    if (!popup) return;
    if (popup.kind === "menu") ref.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus();
    const away = (e: Event) => {
      if (!ref.current?.contains(e.target as Node)) close(popup.id, false);
    };
    document.addEventListener("mousedown", away);
    document.addEventListener("wheel", away);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("wheel", away);
    };
  }, [popup]);

  if (!popup || !nb) return null;

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      return close(nb.id, true);
    }
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const all = [...(ref.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? [])];
    const i = all.indexOf(document.activeElement as HTMLElement);
    all[Math.min(Math.max(i + step, 0), all.length - 1)]?.focus();
  };

  if (popup.kind === "icon") {
    return (
      <div ref={ref} className="menu context-menu icon-picker" role="menu" aria-label={`Icon for ${nb.name}`} style={pos}>
        <IconGrid
          current={notebookIcon(nb)}
          onCancel={() => close(nb.id, true)}
          onPick={(icon) => {
            close(nb.id, true);
            setNotebookIcon(nb.id, icon === "folder" ? null : icon);
          }}
        />
      </div>
    );
  }

  const groups: Item[][] = [
    [{ label: "Copy Notebook ID", run: () => navigator.clipboard.writeText(nb.id) }],
    [
      { label: "New Sub Notebook…", run: () => setNotebookDraft({ parentId: nb.id }) },
      { label: "Rename Notebook…", run: () => setNotebookDraft({ id: nb.id }), keys: keyFor("rename-notebook") },
      { label: "Change Notebook Icon…", run: () => setNotebookPopup({ ...popup, kind: "icon" }) },
      { label: "Move Notebook…", run: () => startMoveNotebook(nb.id) },
    ],
    [{ label: "Delete Notebook", run: () => deleteNotebook(nb.id), keys: keyFor("delete-notebook"), danger: true }],
  ];

  return (
    <div ref={ref} className="menu context-menu" role="menu" aria-label={`${nb.name} actions`} style={pos} onKeyDown={onKeyDown}>
      {groups.map((group, g) => (
        <div className="menu-group" key={g}>
          {group.map((item) => (
            <button
              key={item.label}
              role="menuitem"
              className={item.danger ? "row danger" : "row"}
              onClick={() => {
                setNotebookPopup(null);
                item.run();
              }}
            >
              <span className="label">{item.label}</span>
              {item.keys && <kbd>{item.keys}</kbd>}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}
