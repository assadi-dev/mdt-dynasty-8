import { fireEvent, render, screen } from "@testing-library/react"
import { ArrowRight } from "lucide-react"
import { expect, test, vi } from "vitest"

import { ArrowButton } from "../components/arrow-button"

test("un bouton nommé, de 34 px par défaut, qui transmet le clic", () => {
  const onClick = vi.fn()
  render(<ArrowButton icon={ArrowRight} label="Suivant" onClick={onClick} />)

  const button = screen.getByRole("button", { name: "Suivant" })
  expect(button).toHaveClass("size-8.5", "border-lux-gold/40")
  fireEvent.click(button)
  expect(onClick).toHaveBeenCalledTimes(1)
})

test("la taille `md` fait 46 px, celle des flèches du carrousel des décorateurs", () => {
  render(<ArrowButton icon={ArrowRight} label="Suivant" size="md" />)

  expect(screen.getByRole("button", { name: "Suivant" })).toHaveClass(
    "size-11.5"
  )
})

test("désactivé, le rond s'éteint (ni bordure or, ni survol) et ne répond plus au clic", () => {
  const onClick = vi.fn()
  render(
    <ArrowButton icon={ArrowRight} label="Suivant" onClick={onClick} disabled />
  )

  const button = screen.getByRole("button", { name: "Suivant" })
  expect(button).toBeDisabled()
  expect(button).toHaveClass("border-lux-cream/12", "text-lux-text-disabled")
  expect(button).not.toHaveClass("border-lux-gold/40")
  expect(button.className).not.toContain("hover:bg-lux-gold/16")
  fireEvent.click(button)
  expect(onClick).not.toHaveBeenCalled()
})
