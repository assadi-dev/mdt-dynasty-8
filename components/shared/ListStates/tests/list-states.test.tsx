import { fireEvent, render, screen } from "@testing-library/react"
import { UsersIcon } from "lucide-react"
import { expect, test, vi } from "vitest"

import { ListEmpty, ListError } from "../list-states"

test("ListError : un message annoncé et « Réessayer »", () => {
  const onRetry = vi.fn()
  render(<ListError onRetry={onRetry} />)

  expect(screen.getByRole("alert")).toHaveTextContent(
    "Impossible de charger les données."
  )
  fireEvent.click(screen.getByRole("button", { name: "Réessayer" }))
  expect(onRetry).toHaveBeenCalledTimes(1)
})

test("ListEmpty : titre et description, sans bouton par défaut", () => {
  render(
    <ListEmpty icon={UsersIcon} title="Aucun client" description="Rien ici." />
  )

  expect(screen.getByText("Aucun client")).toBeInTheDocument()
  expect(screen.getByText("Rien ici.")).toBeInTheDocument()
  expect(screen.queryByRole("button")).not.toBeInTheDocument()
})

test("ListEmpty : le bouton d'action n'apparaît qu'avec son libellé et son action", () => {
  const onAction = vi.fn()
  const { rerender } = render(
    <ListEmpty
      icon={UsersIcon}
      title="Aucun résultat"
      description="…"
      actionLabel="Effacer la recherche"
    />
  )
  // Un libellé sans action : pas de bouton qui ne ferait rien.
  expect(screen.queryByRole("button")).not.toBeInTheDocument()

  rerender(
    <ListEmpty
      icon={UsersIcon}
      title="Aucun résultat"
      description="…"
      actionLabel="Effacer la recherche"
      onAction={onAction}
    />
  )
  fireEvent.click(screen.getByRole("button", { name: "Effacer la recherche" }))
  expect(onAction).toHaveBeenCalledTimes(1)
})
