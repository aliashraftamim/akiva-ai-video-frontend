import { describe, expect, it } from "vitest";
import { slugify, validateArticle } from "./article-editor";

describe("article editor helpers", () => {
  it("builds a URL slug from the title", () => {
    expect(slugify("  How to Choose: AI Video, 2026! ")).toBe("how-to-choose-ai-video-2026");
  });

  it("requires a title and content and checks the source URL", () => {
    expect(validateArticle("", "", "javascript:alert(1)")).toEqual({
      title: "Enter a title.",
      content: "Write or paste the article text.",
      sourceUrl: "Enter a full link starting with https://",
    });
    expect(validateArticle("Title", "Body", "")).toEqual({});
  });
});
