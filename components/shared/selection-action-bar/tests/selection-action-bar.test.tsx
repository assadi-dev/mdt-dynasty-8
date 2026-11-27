import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, test, vi } from "vitest"

import { ActionBarItem } from "@/components/ui/action-bar"

import { SelectionActionBar } from "../selection-action-bar"

function setup(selectedCount: number, offPageCount?: number) {
  const onClear = vi.fn()
  const onSelect = vi.fn((event: Event) => event.preventDefault())
  render(
    <SelectionActionBar
      selectedCount={selectedCount}
      offPageCount={offPageCount}
      onClear={onClear}
    >
      <ActionBarItem onSelect={onSelect}>Supprimer la sélection</ActionBarItem>
    </SelectionActionBar>
  )
  return { onClear, onSelect }
}

describe("SelectionActionBar", () => {
  test("absente tant que rien n'est coché", () => {
    setup(0)
    expect(screen.queryByRole("toolbar")).not.toBeInTheDocument()
  })

  test("affiche le nombre au singulier puis au pluriel", async () => {
    setup(1)
    expect(await screen.findByText(/1\s+sélectionné$/)).toBeInTheDocument()
  })

  test("affiche le nombre au pluriel", async () => {
    setup(3)
    expect(await screen.findByText(/3\s+sélectionnés/)).toBeInTheDocument()
  })

  test.each([
    [1, "sur une autre page"],
    [3, "sur d'autres pages"],
  ])("dit combien (%i) ne sont pas sur la page affichée", async (off, text) => {
    setup(5, off)
    expect(
      await screen.findByText(new RegExp(`, dont ${off} ${text}`))
    ).toBeInTheDocument()
  })

  test("tout sur la page affichée : le nombre seul", async () => {
    setup(2, 0)
    await screen.findByRole("toolbar")
    expect(screen.queryByText(/dont/)).not.toBeInTheDocument()
  })

  test("la croix désélectionne", async () => {
    const { onClear } = setup(2)
    fireEvent.click(
      await screen.findByRole("button", { name: "Désélectionner" })
    )
    expect(onClear).toHaveBeenCalledTimes(1)
  })

  test("Échap désélectionne", async () => {
    const { onClear } = setup(2)
    await screen.findByRole("toolbar")
    fireEvent.keyDown(document, { key: "Escape" })
    expect(onClear).toHaveBeenCalledTimes(1)
  })

  test("une action reçoit la sélection de l'appelant", async () => {
    const { onSelect } = setup(2)
    fireEvent.click(
      await screen.findByRole("button", { name: "Supprimer la sélection" })
    )
    expect(onSelect).toHaveBeenCalledTimes(1)
  })
})
