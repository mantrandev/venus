import { describe, expect, it } from "vitest";
import { fileIdFromUri, fileUri, noteIdFromUri, noteLink, noteUri, notebookIdFromUri, notebookUri } from "./notelink";

describe("note links", () => {
  it("builds a URI", () => {
    expect(noteUri("abc")).toBe("venus://note/abc");
  });

  it("reads the id from a URI", () => {
    expect(noteIdFromUri("venus://note/3f2a-9c")).toBe("3f2a-9c");
    expect(noteIdFromUri("venus://note/abc.")).toBe("abc");
    expect(noteIdFromUri("venus://note/")).toBeNull();
    expect(noteIdFromUri("https://example.com")).toBeNull();
  });

  it("builds a Markdown link", () => {
    expect(noteLink("abc", "Plan")).toBe("[Plan](venus://note/abc)");
    expect(noteLink("abc", "  ")).toBe("[Untitled](venus://note/abc)");
    expect(noteLink("abc", "a [b] \\ c")).toBe("[a \\[b\\] \\\\ c](venus://note/abc)");
  });
});

describe("notebook links", () => {
  it("builds a URI and reads the id back", () => {
    expect(notebookUri("abc")).toBe("venus://notebook/abc");
    expect(notebookIdFromUri("venus://notebook/3f2a-9c")).toBe("3f2a-9c");
    expect(notebookIdFromUri("venus://notebook/")).toBeNull();
    expect(notebookIdFromUri("venus://note/abc")).toBeNull();
    expect(noteIdFromUri("venus://notebook/abc")).toBeNull();
  });
});

describe("file links", () => {
  it("builds a URI and reads the id back", () => {
    expect(fileUri("abc")).toBe("venus://file/abc");
    expect(fileIdFromUri("venus://file/3f2a-9c")).toBe("3f2a-9c");
    expect(fileIdFromUri("venus://file/")).toBeNull();
    expect(fileIdFromUri("venus://note/abc")).toBeNull();
    expect(noteIdFromUri("venus://file/abc")).toBeNull();
  });
});
