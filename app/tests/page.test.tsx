import { render, screen } from "@testing-library/react"
import { expect, test } from "vitest"

import Page from "../page"

test("affiche le titre Dynasty 8", () => {
  render(<Page />)
  expect(
    screen.getByRole("heading", { level: 1, name: "Dynasty 8" })
  ).toBeInTheDocument()
})
