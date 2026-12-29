import { describe, expect, it } from "vitest";
import { renderCode, renderInline, renderText } from "@/content/render-markdown";

describe("renderText", () => {
  it("renders paragraphs and inline code", () => {
    expect(renderText("One `x = 1` here.\n\nTwo.")).toBe("<p>One <code>x = 1</code> here.</p>\n<p>Two.</p>");
  });

  it("escapes raw HTML instead of passing it through", () => {
    expect(renderText('<script>alert(1)</script> & <img src=x onerror="y">')).toBe(
      "<p>&lt;script&gt;alert(1)&lt;/script&gt; &amp; &lt;img src=x onerror=&quot;y&quot;&gt;</p>",
    );
  });

  it("leaves other Markdown syntax as plain text", () => {
    const html = renderText("**bold** _em_ [link](http://x.example) # no heading\n1. no list");
    expect(html).not.toMatch(/<(strong|em|a|h1|ol|li)/);
    expect(html).toContain("**bold** _em_ [link](http://x.example)");
  });

  it("escapes HTML inside inline code", () => {
    expect(renderInline("Use `<b>` and `__init__`")).toBe("Use <code>&lt;b&gt;</code> and <code>__init__</code>");
  });
});

describe("renderCode", () => {
  it("highlights Python with token spans and escapes it", () => {
    const html = renderCode('if x < 1:\n    print("<b>")', "python");
    expect(html).toContain('<span class="hljs-keyword">if</span>');
    expect(html).toContain("&lt;");
    expect(html).not.toContain("<b>");
  });

  it("escapes console and text code without highlighting", () => {
    expect(renderCode("a && b > c", "console")).toBe("a &amp;&amp; b &gt; c");
    expect(renderCode("<x>", "text")).toBe("&lt;x&gt;");
  });
});
