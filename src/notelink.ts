export const noteUri = (id: string) => `venus://note/${id}`;

export const noteIdFromUri = (url: string) => /^venus:\/\/note\/([A-Za-z0-9-]+)/.exec(url)?.[1] ?? null;

export const notebookUri = (id: string) => `venus://notebook/${id}`;

export const notebookIdFromUri = (url: string) => /^venus:\/\/notebook\/([A-Za-z0-9-]+)/.exec(url)?.[1] ?? null;

export const fileUri = (id: string) => `venus://file/${id}`;

export const fileIdFromUri = (url: string) => /^venus:\/\/file\/([A-Za-z0-9-]+)/.exec(url)?.[1] ?? null;

export const noteLink = (id: string, title: string) =>
  `[${(title.trim() || "Untitled").replace(/[\\[\]]/g, "\\$&")}](${noteUri(id)})`;
