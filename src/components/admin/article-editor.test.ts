import { describe, expect, it } from "vitest";
import { ApiError } from "@/lib/api";
import { describeSaveFailure, slugify, titleFromFileName, validateArticle } from "./article-editor";

describe("article editor helpers", () => {
  it("builds a URL slug from the title the way the API does", () => {
    expect(slugify("  How to Choose: AI Video, 2026! ")).toBe("how-to-choose-ai-video-2026");
    expect(slugify("Café déjà vu")).toBe("cafe-deja-vu");
    expect(slugify("ভিডিও")).toBe("article");
    expect(slugify("a".repeat(79) + " b")).toBe("a".repeat(79));
  });

  it("requires a title and content and checks the source URL", () => {
    expect(validateArticle("", "", "javascript:alert(1)")).toEqual({
      title: "Enter a title.",
      content: "Write or paste the article text.",
      sourceUrl: "Enter a full link starting with https://",
    });
    expect(validateArticle("Title", "Body", "")).toEqual({});
    expect(validateArticle("Title", "Body", "https://localhost")).toHaveProperty("sourceUrl");
  });

  it("applies the API length limits", () => {
    expect(validateArticle("t".repeat(201), "Body", "", "e".repeat(501))).toEqual({
      title: "Keep the title under 200 characters.",
      excerpt: "Keep the excerpt under 500 characters.",
    });
    expect(validateArticle("Title", "x".repeat(200_001), "")).toEqual({ content: "The article is too long." });
  });

  it("maps API failures to field or form messages", () => {
    expect(
      describeSaveFailure(new ApiError(400, "Invalid", { fieldErrors: { title: ["Taken title."], sourceUrl: ["Bad link."] } })),
    ).toEqual({ title: "Taken title.", sourceUrl: "Bad link." });
    expect(describeSaveFailure(new ApiError(400, "Invalid", { formErrors: ["Send at least one field."] }))).toEqual({
      form: "The article was not accepted. Check the fields and try again.",
    });
    expect(describeSaveFailure(new ApiError(404, "Not found")).form).toMatch(/no longer exists/);
    expect(describeSaveFailure(new ApiError(429, "Slow down")).form).toMatch(/Too many requests/);
    expect(describeSaveFailure(new ApiError(0, "Could not reach the server.")).form).toBe("Could not reach the server.");
    expect(describeSaveFailure(new ApiError(500, "Boom")).form).toMatch(/could not save/);
    expect(describeSaveFailure(new Error("x")).form).toBe("Something went wrong. Try again.");
  });

  it("suggests a title from an uploaded file name", () => {
    expect(titleFromFileName("my-first_post.md")).toBe("my first post");
    expect(titleFromFileName("Notes.MARKDOWN")).toBe("Notes");
  });
});
