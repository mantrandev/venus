import type { Note, Status } from "./types";

export interface Template {
  id: string;
  category: string;
  name: string;
  description: string;
  title: string;
  body: string;
  status: Status;
  tags: string[];
  custom: boolean;
}

const files = import.meta.glob<string>("./templates/*/*.md", { query: "?raw", import: "default", eager: true });

const frontMatter = /^---\n([\s\S]*?)\n---\n*/;
const guide = /^> # !.*\n?(?:>.*\n?)*/gm;

export function parseTemplate(source: string) {
  const match = frontMatter.exec(source);
  const lines = match?.[1].split("\n") ?? [];
  const at = lines.indexOf("_template:");
  if (!match || at < 0) return { fields: {} as Record<string, string>, body: source };
  let end = at + 1;
  while (/^\s/.test(lines[end] ?? "")) end++;
  const fields: Record<string, string> = {};
  for (const line of lines.slice(at + 1, end)) {
    const field = /^\s+(\w+):\s*(.+)$/.exec(line);
    if (field) fields[field[1]] = field[2].trim().replace(/^(["'])(.*)\1$/, "$2");
  }
  const rest = [...lines.slice(0, at), ...lines.slice(end)];
  const body = source.slice(match[0].length);
  return { fields, body: rest.length ? `---\n${rest.join("\n")}\n---\n${body}` : body };
}

function formatDate(date: Date, format: string) {
  const pad = (n: number) => String(n).padStart(2, "0");
  const name = (options: Intl.DateTimeFormatOptions) => date.toLocaleDateString("en-US", options);
  const parts: Record<string, () => string> = {
    Y: () => String(date.getFullYear()),
    y: () => pad(date.getFullYear() % 100),
    m: () => pad(date.getMonth() + 1),
    d: () => pad(date.getDate()),
    H: () => pad(date.getHours()),
    M: () => pad(date.getMinutes()),
    S: () => pad(date.getSeconds()),
    A: () => name({ weekday: "long" }),
    a: () => name({ weekday: "short" }),
    B: () => name({ month: "long" }),
    b: () => name({ month: "short" }),
  };
  return format.replace(/%(\w)/g, (all, key: string) => parts[key]?.() ?? all);
}

export function fillIn(text: string, now = new Date()) {
  return text
    .replace(/\{\{\s*(["'])now\1\s*\|\s*date:\s*(["'])(.*?)\2\s*\}\}/g, (_all, _q, _r, format: string) => formatDate(now, format))
    .replace(/\{%\s*uuid\s*%\}/g, () => crypto.randomUUID());
}

export const withoutGuides = (body: string) => body.replace(guide, "").trimEnd() + "\n";

export const exampleOf = (body: string) =>
  (body.match(guide) ?? [])
    .filter((block) => block.startsWith("> # !Example"))
    .map((block) => block.replace(/^> # !.*\n?/, "").replace(/^> ?/gm, ""))
    .join("\n")
    .trim();

function toTemplate(source: string, rest: Pick<Template, "id" | "category" | "name" | "status" | "tags" | "custom">): Template {
  const { fields, body } = parseTemplate(source);
  return {
    ...rest,
    body,
    title: fields.title ?? rest.name,
    description: fields.description ?? "",
    status: rest.status === "none" ? ((fields.status as Status | undefined) ?? "none") : rest.status,
  };
}

export const builtinTemplates = Object.entries(files).map(([path, source]) => {
  const [category, file] = path.split("/").slice(-2);
  return toTemplate(source, { id: path, category, name: file.replace(/\.md$/, ""), status: "none", tags: [], custom: false });
});

export const customTemplate = (note: Note) =>
  toTemplate(note.body, { id: note.id, category: "Custom", name: note.title || "Untitled", status: note.status, tags: note.tags, custom: true });
