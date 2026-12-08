import { describe, expect, it } from "vitest";
import { imageAlt, withImageWidth } from "./image";

describe("image size in the alt text", () => {
  it("reads the width and leaves the rest as the alt", () => {
    expect(imageAlt("clipboard")).toEqual({ alt: "clipboard", width: null });
    expect(imageAlt("clipboard w:50%")).toEqual({ alt: "clipboard", width: "50%" });
    expect(imageAlt("a width:120 b")).toEqual({ alt: "a b", width: "120px" });
    expect(imageAlt("w:30% w:2em")).toEqual({ alt: "", width: "2em" });
    expect(imageAlt("w:auto")).toEqual({ alt: "", width: null });
    expect(imageAlt("how: it works")).toEqual({ alt: "how: it works", width: null });
  });

  it("sets, replaces and clears the width", () => {
    expect(withImageWidth("clipboard", "50%")).toBe("clipboard w:50%");
    expect(withImageWidth("clipboard w:30%", "100%")).toBe("clipboard w:100%");
    expect(withImageWidth("clipboard width:30%", null)).toBe("clipboard");
    expect(withImageWidth("", "30%")).toBe("w:30%");
  });
});
