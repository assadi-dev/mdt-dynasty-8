import { render, screen } from "@testing-library/react"
import { expect, test } from "vitest"

import { ServerErrorAlert } from "../server-error-alert"

test("affiche le message dans une alerte annoncée aux technologies d'assistance", () => {
  render(<ServerErrorAlert message="Email ou mot de passe incorrect." />)
  expect(screen.getByRole("alert")).toHaveTextContent(
    "Email ou mot de passe incorrect."
  )
})

test("sans message, rien n'est affiché", () => {
  render(<ServerErrorAlert message={null} />)
  expect(screen.queryByRole("alert")).not.toBeInTheDocument()
})

test("par défaut l'alerte se pose au-dessus des champs : marge dessous", () => {
  render(<ServerErrorAlert message="Refusé." />)
  expect(screen.getByRole("alert")).toHaveClass("mb-5")
  expect(screen.getByRole("alert")).not.toHaveClass("mt-5")
})

test('`placement="below"` la pose sous le dernier champ : marge dessus, pas dessous', () => {
  render(<ServerErrorAlert message="Refusé." placement="below" />)
  expect(screen.getByRole("alert")).toHaveClass("mt-5")
  expect(screen.getByRole("alert")).not.toHaveClass("mb-5")
})

test("la marge est dans l'enveloppe qui se déplie : elle apparaît avec l'alerte, sans saut", () => {
  render(<ServerErrorAlert message="Refusé." placement="below" />)
  const wrapper = screen.getByRole("alert").parentElement
  expect(wrapper).toHaveClass("overflow-hidden")
})

test("garde l'habillage d'alerte du formulaire de connexion, quelle que soit sa place", () => {
  for (const placement of ["above", "below"] as const) {
    const { unmount } = render(
      <ServerErrorAlert message="Refusé." placement={placement} />
    )
    expect(screen.getByRole("alert")).toHaveClass(
      "rounded-md",
      "border",
      "bg-danger",
      "text-danger-foreground",
      "dark:bg-destructive/16",
      "dark:text-destructive-foreground"
    )
    unmount()
  }
})
