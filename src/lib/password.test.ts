import { describe, expect, it } from "vitest";
import { confirmPasswordError, newPasswordError } from "./password";

describe("newPasswordError", () => {
  it("accepts 12 characters up to 72 bytes", () => {
    expect(newPasswordError("x".repeat(12))).toBeUndefined();
    expect(newPasswordError("x".repeat(72))).toBeUndefined();
  });

  it.each([
    ["", "Enter a new password."],
    ["x".repeat(11), "Use at least 12 characters."],
    ["x".repeat(73), "Use at most 72 bytes."],
    // 37 two-byte characters = 74 bytes, although only 37 characters long.
    ["é".repeat(37), "Use at most 72 bytes."],
  ])("rejects %j", (value, message) => {
    expect(newPasswordError(value)).toBe(message);
  });
});

describe("confirmPasswordError", () => {
  it("asks for the repeat, then checks that it matches", () => {
    expect(confirmPasswordError("a-password", "")).toBe("Repeat the new password.");
    expect(confirmPasswordError("a-password", "b-password")).toBe("The passwords do not match.");
    expect(confirmPasswordError("a-password", "a-password")).toBeUndefined();
  });
});
