import { describe, expect, it } from "vitest";
import { noteMarkdown } from "./export";

describe("noteMarkdown", () => {
  it("puts the title first", () => {
    expect(noteMarkdown("T", "b")).toBe("# T\n\nb");
    expect(noteMarkdown(" ", "b")).toBe("b");
  });
});
