import { describe, expect, it } from "vitest";
import { article, embedImages, fileName, noteMarkdown, page, renderBody } from "./export";

describe("noteMarkdown", () => {
  it("puts the title first", () => {
    expect(noteMarkdown("T", "b")).toBe("# T\n\nb");
    expect(noteMarkdown(" ", "b")).toBe("b");
  });
});

describe("embedImages", () => {
  const dataUrl = async (id: string) => {
    if (id === "gone") throw new Error("not found");
    return `data:image/png;base64,${id}`;
  };

  it("puts stored images into the page and leaves the rest", async () => {
    const html = renderBody("![a w:30%](venus://file/a-1) ![a](venus://file/a-1) ![b](https://x.dev/b.png) ![c](venus://file/gone)\n\n`src=\"venus://file/a-1\"`");
    const out = await embedImages(html, dataUrl);
    expect(out.match(/<img src="data:image\/png;base64,a-1"/g)).toHaveLength(2);
    expect(out).toContain('style="width:30%"');
    expect(out).toContain('src="https://x.dev/b.png"');
    expect(out).toContain('<img src="venus://file/gone"');
    expect(out).toContain("<code>src=&quot;venus://file/a-1&quot;</code>");
  });
});

describe("renderBody", () => {
  it("renders headings and task lists", () => {
    expect(renderBody("# Head")).toBe("<h1>Head</h1>");
    expect(renderBody("- [x] done")).toContain('<input type="checkbox" disabled="" checked=""/>');
  });

  it("highlights code and leaves mermaid as code", () => {
    const code = renderBody("```ts\nconst x = 1;\n```");
    expect(code).toContain('class="hljs language-ts"');
    expect(code).toContain("hljs-keyword");
    const diagram = renderBody("```mermaid\nflowchart LR\n A-->B\n```");
    expect(diagram).toContain("language-mermaid");
    expect(diagram).not.toContain("<svg");
  });

  it("writes math as MathML", () => {
    const out = renderBody("$a^2$");
    expect(out).toContain("<math");
    expect(out).not.toContain("katex-html");
  });

  it("escapes raw HTML", () => {
    const out = renderBody("<script>alert(1)</script>");
    expect(out).toContain("&lt;script&gt;");
    expect(out).not.toContain("<script");
  });

  it("drops preload links", () => {
    expect(renderBody("![a](https://example.com/a.png)").startsWith("<link")).toBe(false);
  });

  it("keeps note links and drops script links", () => {
    expect(renderBody("[n](venus://note/abc-123)")).toContain('href="venus://note/abc-123"');
    expect(renderBody("[n](venus://notebook/abc-123)")).toContain('href="venus://notebook/abc-123"');
    expect(renderBody("[b](javascript:alert(1))")).toContain('href=""');
  });

  it("applies an image width from the alt text", () => {
    const html = renderBody("![a w:50%](https://example.com/a.png)");
    expect(html).toContain('alt="a"');
    expect(html).toContain('style="width:50%"');
  });

  it("keeps pasted image links", () => {
    expect(renderBody("![clipboard](venus://file/abc-123)")).toContain('src="venus://file/abc-123"');
  });

  it("renders tables", () => {
    expect(renderBody("| a |\n| - |\n| 1 |")).toContain("<table>");
  });
});

describe("page", () => {
  it("adds an escaped title", () => {
    expect(article("A & B", "x").startsWith("<h1>A &amp; B</h1>")).toBe(true);
    expect(article("", "x")).not.toContain("<h1>");
  });

  it("wraps content in a document", () => {
    const out = page("T", "<p>x</p>", "p{}");
    expect(out.startsWith("<!doctype html>")).toBe(true);
    expect(out).toContain("<title>T</title>");
    expect(out).toContain("<style>p{}</style>");
    expect(out).toContain('<main class="prev"><p>x</p></main>');
  });

  it("makes a safe file name", () => {
    expect(fileName("a/b: c?", "md")).toBe("a b c.md");
    expect(fileName("", "html")).toBe("Untitled.html");
    expect(fileName("..hidden", "md")).toBe("hidden.md");
  });
});
