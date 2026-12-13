import { Fragment, useRef, useState, type ReactNode } from "react";
import { useShallow } from "zustand/react/shallow";
import {
  createNotebook,
  deleteNotebook,
  dropNotebook,
  renameNotebook,
  setCollapsed,
  setNotebookDraft as setDraft,
  setNotebookIcon,
  setNotebookPopup,
  setView,
  toggleTheme,
  useStore,
  type Draft,
  type View,
} from "../store";
import { startDrag } from "../drag";
import { notebookUri } from "../notelink";
import type { Notebook } from "../types";
import { Icon, notebookIcon, type IconName } from "./icons";
import { IconGrid, NotebookPopup } from "./NotebookMenu";
import { Dot, statusLabel, statuses } from "./StatusMenu";

const indent = (depth: number) => (depth === 0 ? undefined : { paddingLeft: 8 + depth * 16 });

const iconValue = (icon: IconName) => (icon === "folder" ? null : icon);

function NameInput({
  depth,
  initial,
  initialIcon,
  onDone,
}: {
  depth: number;
  initial: string;
  initialIcon: IconName;
  onDone: (name: string | null, icon: IconName) => void;
}) {
  const done = useRef(false);
  const input = useRef<HTMLInputElement>(null);
  const [icon, setIcon] = useState(initialIcon);
  const [picking, setPicking] = useState(false);
  const finish = (name: string | null) => {
    if (done.current) return;
    done.current = true;
    onDone(name?.trim() || null, icon);
  };
  const back = () => {
    setPicking(false);
    input.current?.focus();
  };
  return (
    <div
      className="row row-input name-edit"
      style={indent(depth)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) finish(input.current?.value ?? null);
      }}
    >
      <button
        type="button"
        className="name-icon"
        aria-label="Choose icon"
        aria-haspopup="menu"
        aria-expanded={picking}
        title="Choose icon (Tab)"
        onClick={() => (picking ? back() : setPicking(true))}
      >
        <Icon name={icon} />
      </button>
      <input
        ref={input}
        autoFocus
        aria-label="Notebook name"
        placeholder="Notebook name"
        defaultValue={initial}
        onFocus={(e) => e.currentTarget.select()}
        onKeyDown={(e) => {
          if (e.key === "Enter") finish(e.currentTarget.value);
          if (e.key === "Escape") finish(null);
          if (e.key === "Tab" && !e.shiftKey) {
            e.preventDefault();
            setPicking(true);
          }
        }}
      />
      {picking && (
        <div className="icon-pop" role="menu" aria-label="Notebook icon">
          <IconGrid
            current={icon}
            onCancel={back}
            onPick={(next) => {
              setIcon(next);
              back();
            }}
          />
        </div>
      )}
    </div>
  );
}

export function Sidebar() {
  const { notebooks, tags, counts, view, theme, draft, collapsed } = useStore(
    useShallow((s) => ({
      notebooks: s.notebooks,
      tags: s.tags,
      counts: s.counts,
      view: s.view,
      theme: s.theme,
      draft: s.notebookDraft,
      collapsed: s.collapsed,
    })),
  );
  const current = JSON.stringify(view);

  const item = (target: View, label: ReactNode, count?: number) => {
    const on = JSON.stringify(target) === current;
    return (
      <button
        className={on ? "row on" : "row"}
        aria-current={on || undefined}
        data-view={JSON.stringify(target)}
        tabIndex={on ? 0 : -1}
        onClick={() => setView(target)}
      >
        {label}
        {count ? <span className="n">{count}</span> : null}
      </button>
    );
  };

  const create = (parentId: string | null) => (name: string | null, icon: IconName) => {
    setDraft(null);
    if (name) createNotebook(name, parentId ?? undefined, iconValue(icon));
  };

  const tree = (parentId: string | null, depth: number): ReactNode =>
    notebooks
      .filter((nb) => nb.parentId === parentId)
      .sort((a, b) => a.position - b.position)
      .map((nb) => (
        <Fragment key={nb.id}>
          {draft && "id" in draft && draft.id === nb.id ? (
            <NameInput
              depth={depth}
              initial={nb.name}
              initialIcon={notebookIcon(nb)}
              onDone={(name, icon) => {
                setDraft(null);
                if (name && name !== nb.name) renameNotebook(nb.id, name);
                if (name && icon !== notebookIcon(nb)) setNotebookIcon(nb.id, iconValue(icon));
              }}
            />
          ) : (
            <NotebookRow
              nb={nb}
              depth={depth}
              on={view.notebookId === nb.id}
              collapsed={collapsed.includes(nb.id) ? true : notebooks.some((c) => c.parentId === nb.id) ? false : undefined}
              setDraft={setDraft}
            />
          )}
          {draft && "parentId" in draft && draft.parentId === nb.id && (
            <NameInput depth={depth + 1} initial="" initialIcon="folder" onDone={create(nb.id)} />
          )}
          {!collapsed.includes(nb.id) && tree(nb.id, depth + 1)}
        </Fragment>
      ));

  return (
    <aside className="sidebar">
      <div className="titlebar" data-tauri-drag-region />
      <nav className="nav" aria-label="Filters">
        {item({}, <><Icon name="notes" />All Notes</>, counts?.all)}
        {item({ pinned: true }, <><Icon name="star" />Pinned</>, counts?.pinned)}
        {item({ template: true }, <><Icon name="template" />Templates</>, counts?.templates)}
        <h6>
          Notebooks
          <button className="h6-btn" aria-label="New notebook" onClick={() => setDraft({ parentId: null })}>
            +
          </button>
        </h6>
        {tree(null, 0)}
        {draft && "parentId" in draft && draft.parentId === null && <NameInput depth={0} initial="" initialIcon="folder" onDone={create(null)} />}
        <h6>Status</h6>
        {statuses.map((s) => (
          <Fragment key={s}>{item({ status: s }, <><Dot status={s} />{statusLabel[s]}</>, counts?.byStatus[s])}</Fragment>
        ))}
        {tags.length > 0 && <h6>Tags</h6>}
        <div className="tagrow">
          {tags.map((t) => (
            <button
              key={t.name}
              className={view.tag === t.name ? "tag on" : "tag"}
              aria-pressed={view.tag === t.name}
              data-view={JSON.stringify({ tag: t.name })}
              tabIndex={view.tag === t.name ? 0 : -1}
              title={`${t.count} notes`}
              onClick={() => setView(view.tag === t.name ? {} : { tag: t.name })}
            >
              {t.name}
            </button>
          ))}
        </div>
        <div className="nav-gap" />
        {item({ trashed: true }, <><Icon name="trash" />Trash</>, counts?.trash)}
      </nav>
      <div className="side-foot">
        <button className="iconbtn" aria-label="Switch theme" title="Switch theme" onClick={toggleTheme}>
          <Icon name={theme === "dark" ? "moon" : "sun"} />
        </button>
        <span className="sync">Local</span>
      </div>
      <NotebookPopup />
    </aside>
  );
}

function NotebookRow({
  nb,
  depth,
  on,
  collapsed,
  setDraft,
}: {
  nb: Notebook;
  depth: number;
  on: boolean;
  collapsed?: boolean;
  setDraft: (d: Draft) => void;
}) {
  return (
    <div className="nb">
      <button
        className={on ? "row on" : "row"}
        style={indent(depth)}
        aria-current={on || undefined}
        aria-expanded={collapsed === undefined ? undefined : !collapsed}
        data-view={JSON.stringify({ notebookId: nb.id })}
        data-notebook={nb.id}
        tabIndex={on ? 0 : -1}
        onClick={() => setView({ notebookId: nb.id })}
        draggable
        onDragStart={(e) => startDrag(e, "data-notebook", notebookUri(nb.id), true, (over, place) => dropNotebook(nb.id, over, place))}
        onDoubleClick={() => setDraft({ id: nb.id })}
        onContextMenu={(e) => {
          e.preventDefault();
          setNotebookPopup({ id: nb.id, x: e.clientX, y: e.clientY, kind: "menu" });
        }}
      >
        <Icon
          name={notebookIcon(nb)}
          className="ico nb-icon"
          onClick={(e) => {
            e.stopPropagation();
            const r = e.currentTarget.closest(".row")!.getBoundingClientRect();
            setNotebookPopup({ id: nb.id, x: r.left, y: r.bottom + 4, kind: "icon" });
          }}
        />
        <span className="label">{nb.name}</span>
        {collapsed !== undefined && (
          <Icon
            name="chevron"
            className={collapsed ? "ico caret" : "ico caret open"}
            onClick={(e) => {
              e.stopPropagation();
              setCollapsed(nb.id, !collapsed);
            }}
          />
        )}
        <span className="n">{nb.noteCount}</span>
      </button>
      <span className="nb-actions">
        <button className="mini" aria-label={`New notebook in ${nb.name}`} title="New notebook inside" onClick={() => setDraft({ parentId: nb.id })}>
          <Icon name="plus" />
        </button>
        <button className="mini" aria-label={`Rename ${nb.name}`} title="Rename" onClick={() => setDraft({ id: nb.id })}>
          <Icon name="pencil" />
        </button>
        <button className="mini" aria-label={`Delete ${nb.name}`} title="Delete notebook, move its notes to trash" onClick={() => deleteNotebook(nb.id)}>
          <Icon name="trash" />
        </button>
      </span>
    </div>
  );
}
