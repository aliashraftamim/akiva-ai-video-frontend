import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MarkdownView } from "./markdown-view";

describe("MarkdownView", () => {
  it("renders headings, lists, emphasis and safe links", () => {
    render(
      <MarkdownView source={"## Title\n\nSome **bold** text.\n\n- one\n- two\n\n[Site](https://example.com)"} />,
    );

    expect(screen.getByRole("heading", { name: "Title" })).toBeInTheDocument();
    expect(screen.getByText("bold").tagName).toBe("STRONG");
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByRole("link", { name: "Site" })).toHaveAttribute("href", "https://example.com");
  });

  it("never injects raw HTML", () => {
    const { container } = render(<MarkdownView source={'<img src=x onerror="alert(1)"> <script>x</script>'} />);

    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("script")).toBeNull();
    expect(container).toHaveTextContent("<img src=x");
  });

  it("renders non-http links as plain text", () => {
    render(<MarkdownView source="[click](javascript:alert)" />);

    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.getByText("click")).toBeInTheDocument();
  });
});
