export type Status = "none" | "active" | "on_hold" | "completed" | "dropped";

export interface Notebook {
  id: string;
  name: string;
  parentId: string | null;
  position: number;
  icon: string | null;
  noteCount: number;
}

export interface NoteSummary {
  id: string;
  notebookId: string | null;
  title: string;
  snippet: string;
  status: Status;
  pinned: boolean;
  tags: string[];
  updatedAt: number;
  deletedAt: number | null;
  isTemplate: boolean;
}

export interface Note extends NoteSummary {
  body: string;
  createdAt: number;
}

export interface NoteFilter {
  notebookId?: string;
  status?: Status;
  tag?: string;
  pinned?: boolean;
  trashed?: boolean;
  template?: boolean;
  query?: string;
  sort?: "updated" | "created" | "title" | "manual";
  sortDir?: "asc" | "desc";
}

export interface NotePatch {
  title?: string;
  body?: string;
  status?: Status;
  pinned?: boolean;
  notebookId?: string | null;
  tags?: string[];
}

export interface TagCount {
  name: string;
  count: number;
}

export interface Counts {
  all: number;
  pinned: number;
  trash: number;
  templates: number;
  byStatus: Record<Status, number>;
}
