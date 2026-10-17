import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, test, vi } from "vitest"

import { Pagination } from "../pagination"

function setup(props: Partial<Parameters<typeof Pagination>[0]> = {}) {
  const onPageChange = vi.fn()
  const onPageSizeChange = vi.fn()
  render(
    <Pagination
      page={2}
      pageCount={4}
      pageSize={15}
      pageSizeOptions={[15, 30, 60]}
      onPageChange={onPageChange}
      onPageSizeChange={onPageSizeChange}
      {...props}
    />
  )
  return { onPageChange, onPageSizeChange }
}

// Les listes de Base UI réagissent aux événements de pointeur complets.
function click(element: HTMLElement) {
  fireEvent.pointerDown(element)
  fireEvent.mouseDown(element)
  fireEvent.pointerUp(element)
  fireEvent.mouseUp(element)
  fireEvent.click(element)
}

describe("Pagination", () => {
  test("affiche « Page 2 sur 4 » et le nombre d'éléments par page", () => {
    setup()
    expect(screen.getByText("Page 2 sur 4")).toBeInTheDocument()
    expect(screen.getByText("Éléments par page")).toBeInTheDocument()
    expect(
      screen.getByRole("combobox", { name: "Nombre d'éléments par page" })
    ).toHaveTextContent("15")
  })

  test("quatre boutons : première, précédente, suivante, dernière", () => {
    const { onPageChange } = setup()

    fireEvent.click(screen.getByRole("button", { name: "Première page" }))
    expect(onPageChange).toHaveBeenLastCalledWith(1)
    fireEvent.click(screen.getByRole("button", { name: "Page précédente" }))
    expect(onPageChange).toHaveBeenLastCalledWith(1)
    fireEvent.click(screen.getByRole("button", { name: "Page suivante" }))
    expect(onPageChange).toHaveBeenLastCalledWith(3)
    fireEvent.click(screen.getByRole("button", { name: "Dernière page" }))
    expect(onPageChange).toHaveBeenLastCalledWith(4)
  })

  test("en première page, « première » et « précédente » sont désactivées", () => {
    setup({ page: 1 })
    expect(screen.getByRole("button", { name: "Première page" })).toBeDisabled()
    expect(
      screen.getByRole("button", { name: "Page précédente" })
    ).toBeDisabled()
    expect(screen.getByRole("button", { name: "Page suivante" })).toBeEnabled()
    expect(screen.getByRole("button", { name: "Dernière page" })).toBeEnabled()
  })

  test("en dernière page, « suivante » et « dernière » sont désactivées", () => {
    setup({ page: 4 })
    expect(screen.getByRole("button", { name: "Page suivante" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Dernière page" })).toBeDisabled()
    expect(
      screen.getByRole("button", { name: "Page précédente" })
    ).toBeEnabled()
  })

  test("une liste vide s'affiche « Page 1 sur 1 », rien à parcourir", () => {
    setup({ page: 1, pageCount: 0 })
    expect(screen.getByText("Page 1 sur 1")).toBeInTheDocument()
    for (const name of [
      "Première page",
      "Page précédente",
      "Page suivante",
      "Dernière page",
    ]) {
      expect(screen.getByRole("button", { name })).toBeDisabled()
    }
  })

  test("choisir une autre taille la signale", async () => {
    const { onPageSizeChange } = setup()

    click(screen.getByRole("combobox", { name: "Nombre d'éléments par page" }))
    click(await screen.findByRole("option", { name: "30" }))

    expect(onPageSizeChange).toHaveBeenCalledWith(30)
  })
})
