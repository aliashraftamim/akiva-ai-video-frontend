import { describe, expect, it } from "vitest";
import { boxNameError, boxUrlError, displayUrl } from "./box-validation";

describe("boxNameError", () => {
  it("accepts a trimmed name up to 80 characters", () => {
    expect(boxNameError("  Frameforge ")).toBeUndefined();
    expect(boxNameError("x".repeat(80))).toBeUndefined();
  });

  it("rejects a blank or long name", () => {
    expect(boxNameError("   ")).toBe("Enter a name.");
    expect(boxNameError("x".repeat(81))).toMatch(/under 80/);
  });
});

describe("boxUrlError", () => {
  it.each(["https://frameforge.ai", " http://sub.example.com/path?a=1 "])("accepts %s", (url) => {
    expect(boxUrlError(url)).toBeUndefined();
  });

  it.each(["", "frameforge.ai", "ftp://frameforge.ai", "javascript:alert(1)", "https://localhost", "https://10.0.0.1"])(
    "rejects %s",
    (url) => {
      expect(boxUrlError(url)).toBe("Enter a full link starting with https://");
    },
  );

  it("rejects a link over 2048 characters", () => {
    expect(boxUrlError(`https://a.com/${"x".repeat(2048)}`)).toBe("The link is too long.");
  });
});

describe("displayUrl", () => {
  it("drops the scheme and a trailing slash", () => {
    expect(displayUrl("https://youtube.com/@mira/")).toBe("youtube.com/@mira");
  });
});
