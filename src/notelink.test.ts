import { describe, expect, it } from "vitest";
import { noteIdFromUri, noteLink, noteUri } from "./notelink";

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
