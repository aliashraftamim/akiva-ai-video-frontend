import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { Button } from "./button"

describe("Button", () => {
  it("renders its label and calls onClick when clicked", async () => {
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Add Your Box</Button>)

    await userEvent.click(screen.getByRole("button", { name: "Add Your Box" }))

    expect(onClick).toHaveBeenCalledOnce()
  })

  it("does not call onClick when disabled", async () => {
    const onClick = vi.fn()
    render(
      <Button disabled onClick={onClick}>
        Submit
      </Button>
    )

    await userEvent.click(screen.getByRole("button", { name: "Submit" }))

    expect(onClick).not.toHaveBeenCalled()
  })

  it("lets a custom className override the variant's conflicting classes", () => {
    render(<Button className="h-12">Tall</Button>)

    const button = screen.getByRole("button", { name: "Tall" })
    expect(button).toHaveClass("h-12")
    expect(button).not.toHaveClass("h-8")
  })
})
