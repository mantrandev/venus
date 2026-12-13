import { useEffect, useMemo, useState } from "react";
import { api } from "../api";
import { keyFor, ownedBy } from "../keymap";
import { applyTemplate, editTemplate, setPalette, useStore } from "../store";
import { builtinTemplates, customTemplate, exampleOf, fillIn, withoutGuides, type Template } from "../templates";
import { fold } from "./CommandPalette";
import { Icon } from "./icons";
import { Preview } from "./Preview";

const loadCustom = async () => {
  const notes = await api.listNotes({ template: true, sort: "title" });
  return (await Promise.all(notes.map((n) => api.getNote(n.id)))).map(customTemplate);
};

function TemplatePreview({ template }: { template: Template }) {
  const body = useMemo(() => fillIn(withoutGuides(template.body)), [template]);
  const example = useMemo(() => exampleOf(template.body), [template]);
  return (
    <div className="tpl-preview">
      <h3>{fillIn(template.title)}</h3>
      {template.description && <p>{template.description}</p>}
      <div className="tpl-page">
        <Preview body={body} readOnly />
      </div>
      {example && (
        <>
          <h4>Example, not added to your note</h4>
          <div className="tpl-page">
            <Preview body={example} readOnly />
          </div>
        </>
      )}
    </div>
  );
}

export function TemplatePicker() {
  const open = useStore((s) => s.palette === "template");
  return open ? <Picker /> : null;
}

function Picker() {
  const [query, setQuery] = useState("");
  const [custom, setCustom] = useState<Template[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    loadCustom().then(setCustom);
  }, []);

  const items = useMemo(() => {
    const words = fold(query).split(/\s+/).filter(Boolean);
    return [...custom, ...builtinTemplates].filter((t) => {
      const text = fold(`${t.name} ${t.category} ${t.description}`);
      return words.every((w) => text.includes(w));
    });
  }, [custom, query]);
  const index = Math.max(0, items.findIndex((t) => t.id === activeId));
  const active: Template | undefined = items[index];

  useEffect(() => {
    document.querySelector(".tpl .row.on")?.scrollIntoView({ block: "nearest" });
  }, [active?.id]);

  const run = (action: (t: Template) => unknown, template: Template | undefined) => {
    if (!template) return;
    setPalette(null);
    action(template);
  };

  return (
    <div className="scrim" onMouseDown={(e) => e.target === e.currentTarget && setPalette(null)}>
      <div className="pal tpl" role="dialog" aria-modal="true" aria-label="Choose a template">
        <div className="pal-in">
          <Icon name="search" />
          <input
            autoFocus
            role="combobox"
            aria-expanded
            aria-controls="tpl-list"
            aria-activedescendant={active && `tpl-${index}`}
            aria-label="Search templates"
            placeholder="Choose a template"
            spellCheck={false}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveId(null);
            }}
            onKeyDown={(e) => {
              const command = ownedBy(e, "palette");
              if (!command) return;
              e.preventDefault();
              const n = items.length || 1;
              if (command === "palette-next") setActiveId(items[(index + 1) % n]?.id);
              if (command === "palette-prev") setActiveId(items[(index + n - 1) % n]?.id);
              if (command === "palette-run") run(applyTemplate, active);
              if (command === "template-edit") run(editTemplate, active);
              if (command === "palette-close") setPalette(null);
            }}
          />
        </div>
        <div className="tpl-body" onMouseDown={(e) => e.preventDefault()}>
          <div className="pal-list" id="tpl-list" role="listbox" aria-label="Templates">
            {items.map((t, i) => (
              <div key={t.id} role="presentation">
                {t.category !== items[i - 1]?.category && <h6>{t.category}</h6>}
                <button
                  id={`tpl-${i}`}
                  className={i === index ? "row on" : "row"}
                  role="option"
                  aria-selected={i === index}
                  tabIndex={-1}
                  title={t.name}
                  onMouseMove={() => setActiveId(t.id)}
                  onClick={() => run(applyTemplate, t)}
                >
                  <span className="label">{fillIn(t.name)}</span>
                </button>
              </div>
            ))}
            {!active && <p className="empty">No matches</p>}
          </div>
          {active && <TemplatePreview key={active.id} template={active} />}
        </div>
        <div className="pal-foot">
          <span>↑↓ move</span>
          <span>↵ apply</span>
          <span>
            {keyFor("template-edit")} {active?.custom ? "edit template" : "save as my template"}
          </span>
          <span>esc close</span>
        </div>
      </div>
    </div>
  );
}
