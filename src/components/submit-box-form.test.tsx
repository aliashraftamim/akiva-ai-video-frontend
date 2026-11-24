import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api";
import { SubmitBoxForm } from "./submit-box-form";

const submitBox = vi.hoisted(() => vi.fn());

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return { ...actual, api: { ...actual.api, submitBox } };
});

const png = (size = 1024) => new File([new Uint8Array(size)], "banner.png", { type: "image/png" });

function fill({
  name = "Frameforge",
  url = "https://frameforge.example.com",
  file = png() as File | null,
} = {}) {
  render(<SubmitBoxForm />);
  if (file) fireEvent.change(screen.getByLabelText("Banner image"), { target: { files: [file] } });
  fireEvent.change(screen.getByLabelText("Name"), { target: { value: name } });
  fireEvent.change(screen.getByLabelText("Website URL"), { target: { value: url } });
}

const submit = () => fireEvent.click(screen.getByRole("button", { name: /submit/i }));

describe("SubmitBoxForm", () => {
  beforeEach(() => {
    // jsdom has no object URLs; the preview only needs a string.
    URL.createObjectURL = vi.fn(() => "blob:preview");
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    submitBox.mockReset();
  });

  it("blocks submission and shows every client-side error", () => {
    render(<SubmitBoxForm />);
    submit();

    expect(screen.getByText("Upload a banner image.")).toBeInTheDocument();
    expect(screen.getByText("Enter a name.")).toBeInTheDocument();
    expect(screen.getByText("Enter a full link starting with https://")).toBeInTheDocument();
    expect(screen.getByLabelText("Name")).toHaveAttribute("aria-invalid", "true");
    expect(submitBox).not.toHaveBeenCalled();
  });

  it("rejects wrong file types, oversized files and links without a real domain", () => {
    fill({
      file: new File(["x"], "banner.gif", { type: "image/gif" }),
      url: "https://localhost",
    });
    submit();
    expect(screen.getByText("Use a JPEG, PNG or WebP image.")).toBeInTheDocument();
    expect(screen.getByText("Enter a full link starting with https://")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Banner image"), {
      target: { files: [png(5 * 1024 * 1024 + 1)] },
    });
    fireEvent.change(screen.getByLabelText("Website URL"), { target: { value: "ftp://example.com" } });
    submit();
    expect(screen.getByText("The image must be 5 MB or smaller.")).toBeInTheDocument();
    expect(screen.getByText("Enter a full link starting with https://")).toBeInTheDocument();
    expect(submitBox).not.toHaveBeenCalled();
  });

  it("sends trimmed values with an empty honeypot and shows the pending state", async () => {
    submitBox.mockResolvedValue(undefined);
    const file = png();
    fill({ name: "  Frameforge  ", url: " https://frameforge.example.com ", file });
    submit();

    expect(await screen.findByText("Thanks — your box is pending review")).toBeInTheDocument();
    expect(screen.getByText(/share APVID\.COM/)).toBeInTheDocument();
    expect(submitBox).toHaveBeenCalledWith({
      name: "Frameforge",
      websiteUrl: "https://frameforge.example.com",
      tagline: "",
      description: "",
      accentColor: undefined,
      highlights: [],
      ctaLabel: "",
      banner: file,
      website: "",
    });

    fireEvent.click(screen.getByRole("button", { name: "Add another box" }));
    expect(screen.getByLabelText("Name")).toHaveValue("");
  });

  it("sends the optional tagline and description, with whitespace collapsed, and previews them", async () => {
    submitBox.mockResolvedValue(undefined);
    fill();
    fireEvent.change(screen.getByLabelText(/Tagline/), { target: { value: "  Cinematic   AI video " } });
    fireEvent.change(screen.getByLabelText(/Short description/), { target: { value: "Prompt in,\nclip out." } });

    const preview = screen.getByRole("complementary", { name: "Preview" });
    expect(within(preview).getByText("Cinematic AI video")).toBeInTheDocument();
    expect(within(preview).getByText("Prompt in, clip out.")).toBeInTheDocument();

    submit();
    await screen.findByText("Thanks — your box is pending review");
    expect(submitBox).toHaveBeenCalledWith(
      expect.objectContaining({ tagline: "Cinematic AI video", description: "Prompt in, clip out." }),
    );
  });

  it("sends the card style and previews it", async () => {
    submitBox.mockResolvedValue(undefined);
    fill();
    const preview = screen.getByRole("complementary", { name: "Preview" });
    // Default style: no button until a colour or label is picked.
    expect(within(preview).queryByText("Visit site")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("radio", { name: "Green" }));
    expect(screen.getByRole("radio", { name: "Green" })).toHaveAttribute("aria-checked", "true");
    expect(within(preview).getByText("Visit site")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Highlight 1"), { target: { value: " 4K   export " } });
    fireEvent.change(screen.getByLabelText("Highlight 3"), { target: { value: "Free trial" } });
    fireEvent.change(screen.getByLabelText("Button text"), { target: { value: "Try free" } });
    expect(within(preview).getByText("4K export")).toBeInTheDocument();
    expect(within(preview).getByText("Try free")).toBeInTheDocument();

    submit();
    await screen.findByText("Thanks — your box is pending review");
    expect(submitBox).toHaveBeenCalledWith(
      expect.objectContaining({ accentColor: "emerald", highlights: ["4K export", "Free trial"], ctaLabel: "Try free" }),
    );
  });

  it("shows an API error for the highlights next to them", async () => {
    submitBox.mockRejectedValue(
      new ApiError(400, "Validation failed", {
        formErrors: [],
        fieldErrors: { highlights: ["Keep each highlight under 40 characters."] },
      }),
    );
    fill();
    submit();

    expect(await screen.findByText("Keep each highlight under 40 characters.")).toBeInTheDocument();
    expect(screen.getByLabelText("Highlight 1")).toHaveAttribute("aria-invalid", "true");
  });

  it("disables the button while the request is in flight", async () => {
    let resolve!: () => void;
    submitBox.mockReturnValue(new Promise<void>((r) => (resolve = r)));
    fill();
    submit();

    const button = await screen.findByRole("button", { name: "Submitting…" });
    expect(button).toBeDisabled();
    submit();
    expect(submitBox).toHaveBeenCalledTimes(1);

    resolve();
    expect(await screen.findByRole("status")).toBeInTheDocument();
  });

  it("puts API field errors on the matching fields", async () => {
    submitBox.mockRejectedValue(
      new ApiError(400, "Validation failed", {
        formErrors: [],
        fieldErrors: { websiteUrl: ["Server says no."], banner: ["Not a real image."] },
      }),
    );
    fill();
    submit();

    expect(await screen.findByText("Server says no.")).toBeInTheDocument();
    expect(screen.getByText("Not a real image.")).toBeInTheDocument();
    expect(screen.getByLabelText("Website URL")).toHaveAttribute("aria-invalid", "true");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Submit for review" })).toBeEnabled();
  });

  it.each([
    [new ApiError(413, "File too large"), "The image must be 5 MB or smaller."],
    [new ApiError(429, "Too many requests"), /submitted several boxes recently/],
    [new ApiError(0, "Could not reach the server."), "Could not reach the server."],
    [new ApiError(400, "Submission rejected."), /could not accept this submission/],
    [new Error("boom"), /Something went wrong/],
  ])("explains a failed request (%s)", async (error, message) => {
    submitBox.mockRejectedValue(error);
    fill();
    submit();

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("clears the form-level error on the next attempt", async () => {
    submitBox.mockRejectedValueOnce(new ApiError(429, "Too many requests")).mockResolvedValueOnce(undefined);
    fill();
    submit();
    expect(await screen.findByRole("alert")).toBeInTheDocument();

    submit();
    await waitFor(() => expect(screen.queryByRole("alert")).not.toBeInTheDocument());
    expect(await screen.findByRole("status")).toBeInTheDocument();
  });
});
