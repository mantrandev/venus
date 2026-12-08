import { defaultUrlTransform } from "react-markdown";
import { noteIdFromUri } from "./notelink";

export const urlTransform = (url: string) => (noteIdFromUri(url) ? url : defaultUrlTransform(url));

export const noteMarkdown = (title: string, body: string) => (title.trim() ? `# ${title.trim()}\n\n${body}` : body);
