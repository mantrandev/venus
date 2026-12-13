import { describe, expect, it } from "vitest";
import { builtinTemplates, customTemplate, exampleOf, fillIn, parseTemplate, withoutGuides } from "./templates";
import type { Note } from "./types";

const now = new Date(2026, 6, 4, 9, 5, 7);

describe("built-in templates", () => {
  it("covers every category, in order", () => {
    const counts = new Map<string, number>();
    for (const t of builtinTemplates) counts.set(t.category, (counts.get(t.category) ?? 0) + 1);
    expect([...counts]).toEqual([
      ["Brainstorming", 3],
      ["Debugging", 10],
      ["Documentation", 2],
      ["Learning", 4],
      ["Planning", 7],
      ["Productivity", 3],
      ["Publishing", 3],
      ["Web development", 3],
    ]);
  });

  it.each(builtinTemplates.map((t) => [t.name, t] as const))("%s is complete", (_name, t) => {
    const body = fillIn(withoutGuides(t.body));
    expect(t.description).not.toBe("");
    expect(["none", "active"]).toContain(t.status);
    expect(body).toMatch(/^## /m);
    expect(body).not.toMatch(/_template|!Example|\{\{/);
    expect(fillIn(t.title)).not.toContain("{{");
  });
});

describe("parseTemplate", () => {
  it("takes the _template block out and keeps other front matter", () => {
    const source = "---\nauthor: me\n_template:\n  title: \"{{ 'now' | date: '%Y' }} - Log\"\n  status: active\nlang: en\n---\n\n## A\n";
    expect(parseTemplate(source)).toEqual({
      fields: { title: "{{ 'now' | date: '%Y' }} - Log", status: "active" },
      body: "---\nauthor: me\nlang: en\n---\n## A\n",
    });
  });

  it("leaves a body without a _template block alone", () => {
    for (const source of ["## A\n", "---\nauthor: me\n---\n\n## A\n", "---\n\ntext\n"]) expect(parseTemplate(source).body).toBe(source);
  });
});

describe("fillIn", () => {
  it("fills in dates and ids", () => {
    expect(fillIn("{{ 'now' | date: '%Y-%m-%d %H:%M:%S' }}", now)).toBe("2026-07-04 09:05:07");
    expect(fillIn('{{"now"|date:"%A %a %B %b %y %Q"}}', now)).toBe("Saturday Sat July Jul 26 %Q");
    expect(fillIn("{% uuid %}")).toMatch(/^[0-9a-f-]{36}$/);
    expect(fillIn("{{ other }}")).toBe("{{ other }}");
  });
});

describe("guides", () => {
  const body = "## A\n\n> a quote\n\n> # !Instructions\n>\n> Be brief.\n\n> # !Example\n>\n> ## A\n>\n> > nested\n";

  it("removes guides and keeps normal quotes", () => {
    expect(withoutGuides(body)).toBe("## A\n\n> a quote\n");
  });

  it("reads the example without its quote marks", () => {
    expect(exampleOf(body)).toBe("## A\n\n> nested");
    expect(exampleOf("## A\n")).toBe("");
  });
});

describe("customTemplate", () => {
  const note = { id: "n1", title: "Weekly", body: "---\n_template:\n  title: Week {{ 'now' | date: '%d' }}\n  status: active\n---\n## Done\n", status: "none", tags: ["work"] } as unknown as Note;

  it("reads the note's front matter", () => {
    expect(customTemplate(note)).toMatchObject({ category: "Custom", name: "Weekly", title: "Week {{ 'now' | date: '%d' }}", body: "## Done\n", status: "active", tags: ["work"] });
  });

  it("lets a status set on the note win", () => {
    expect(customTemplate({ ...note, status: "on_hold" }).status).toBe("on_hold");
  });
});
