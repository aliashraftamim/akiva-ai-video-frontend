import { describe, expect, it } from "vitest";
import { moderationHref, parseModerationParams } from "./box-moderation-params";

describe("parseModerationParams", () => {
  it("defaults to the pending queue on page 1", () => {
    expect(parseModerationParams({})).toEqual({ status: "PENDING", q: "", page: 1 });
  });

  it("reads a valid tab, search and page", () => {
    expect(parseModerationParams({ status: "ALL", q: "  alp ", page: "3" })).toEqual({ status: "ALL", q: "alp", page: 3 });
  });

  it.each([{ status: "approved" }, { status: ["NOPE", "APPROVED"] }, { page: "-1" }, { page: "x" }])(
    "falls back to the defaults for %o",
    (input) => {
      const { status, page } = parseModerationParams(input);
      expect({ status, page }).toEqual({ status: "PENDING", page: 1 });
    },
  );
});

describe("moderationHref", () => {
  it("leaves defaults out of the URL", () => {
    expect(moderationHref({ status: "PENDING", q: "", page: 1 })).toBe("/admin/boxes");
  });

  it("keeps tab, search and page", () => {
    expect(moderationHref({ status: "REJECTED", q: "a b", page: 2 })).toBe("/admin/boxes?status=REJECTED&q=a+b&page=2");
  });
});
