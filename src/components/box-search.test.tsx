import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BoxSearch, SEARCH_DEBOUNCE_MS } from "./box-search";

let search = new URLSearchParams();
const replace = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  useSearchParams: () => search,
}));

const input = () => screen.getByRole("searchbox", { name: "Search the collection" });

describe("BoxSearch", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    search = new URLSearchParams();
  });

  afterEach(() => {
    vi.useRealTimers();
    replace.mockClear();
  });

  it("starts with the query from the URL", () => {
    search = new URLSearchParams("q=sora&page=3");
    render(<BoxSearch />);

    expect(input()).toHaveValue("sora");
    act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS));
    expect(replace).not.toHaveBeenCalled();
  });

  it("searches once after typing stops, on the first page", () => {
    search = new URLSearchParams("page=4");
    render(<BoxSearch />);

    fireEvent.change(input(), { target: { value: "lu" } });
    act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS - 50));
    fireEvent.change(input(), { target: { value: " lumen " } });
    act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS));

    expect(replace).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenCalledWith("/?q=lumen", { scroll: false });
  });

  it("clears the search when the box is emptied", () => {
    search = new URLSearchParams("q=old");
    render(<BoxSearch />);

    fireEvent.change(input(), { target: { value: "" } });
    act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS));

    expect(replace).toHaveBeenCalledWith("/", { scroll: false });
  });

  it("does not search for whitespace-only changes", () => {
    render(<BoxSearch />);

    fireEvent.change(input(), { target: { value: "   " } });
    act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS));

    expect(replace).not.toHaveBeenCalled();
  });

  it("follows the URL on back/forward navigation", () => {
    search = new URLSearchParams("q=first");
    const { rerender } = render(<BoxSearch />);

    search = new URLSearchParams("q=second");
    rerender(<BoxSearch />);

    expect(input()).toHaveValue("second");
  });
});
