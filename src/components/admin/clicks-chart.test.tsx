import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ClicksChart, niceMax, type DailyClicks } from "./clicks-chart";

/** 30 days ending 2026-11-30; day n (1-based) has n clicks, so the total is 465. */
const thirtyDays: DailyClicks[] = Array.from({ length: 30 }, (_, index) => ({
  date: `2026-11-${String(index + 1).padStart(2, "0")}`,
  count: index + 1,
}));

const zeroDays: DailyClicks[] = thirtyDays.map((day) => ({ ...day, count: 0 }));

describe("niceMax", () => {
  it("rounds the peak up to its leading digit and keeps it even", () => {
    expect(niceMax(1234)).toBe(2000);
    expect(niceMax(30)).toBe(30);
    expect(niceMax(7)).toBe(8);
    expect(niceMax(150)).toBe(200);
  });

  it("never returns less than 2, so an all-zero range does not divide by zero", () => {
    expect(niceMax(0)).toBe(2);
    expect(niceMax(1)).toBe(2);
  });
});

describe("ClicksChart", () => {
  it("shows 30 days by default with one bar per day", () => {
    render(<ClicksChart data={thirtyDays} />);

    expect(screen.getByText("465")).toBeInTheDocument();
    expect(screen.getByText("in the last 30 days")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "30 days" })).toHaveAttribute("aria-pressed", "true");
    const bars = within(screen.getByRole("list", { name: "Clicks per day, last 30 days" })).getAllByRole("listitem");
    expect(bars).toHaveLength(30);
    expect(bars[0]).toHaveAccessibleName("Nov 1: 1 clicks");
  });

  it("switches to the last 7 days", async () => {
    const user = userEvent.setup();
    render(<ClicksChart data={thirtyDays} />);

    await user.click(screen.getByRole("button", { name: "7 days" }));

    // Days 24–30: 24 + 25 + … + 30 = 189.
    expect(screen.getByText("189")).toBeInTheDocument();
    expect(screen.getByText("in the last 7 days")).toBeInTheDocument();
    const bars = within(screen.getByRole("list", { name: "Clicks per day, last 7 days" })).getAllByRole("listitem");
    expect(bars).toHaveLength(7);
    expect(bars[0]).toHaveAccessibleName("Nov 24: 24 clicks");
  });

  it("shows a tooltip for the focused day", async () => {
    const user = userEvent.setup();
    render(<ClicksChart data={thirtyDays} />);

    await user.tab(); // 7 days
    await user.tab(); // 30 days
    await user.tab(); // Chart
    await user.tab(); // Table
    await user.tab(); // first bar

    expect(screen.getByRole("status")).toHaveTextContent("Nov 11 clicks");
  });

  it("lists the days newest first in the table view", async () => {
    const user = userEvent.setup();
    render(<ClicksChart data={thirtyDays} />);

    await user.click(screen.getByRole("button", { name: "Table" }));

    const rows = screen.getAllByRole("row");
    expect(rows).toHaveLength(31); // header + 30 days
    expect(rows[1]).toHaveTextContent("Nov 3030");
    expect(rows[30]).toHaveTextContent("Nov 11");
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  it("shows an empty state when the range has no clicks", async () => {
    const user = userEvent.setup();
    const recentQuiet = thirtyDays.map((day, index) => (index >= 23 ? { ...day, count: 0 } : day));
    render(<ClicksChart data={recentQuiet} />);

    expect(screen.queryByText(/No verified clicks/)).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "7 days" }));

    expect(screen.getByText("No verified clicks in the last 7 days.")).toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  it("shows the empty state for a site with no clicks at all", () => {
    render(<ClicksChart data={zeroDays} />);

    expect(screen.getByText("No verified clicks in the last 30 days.")).toBeInTheDocument();
  });
});
