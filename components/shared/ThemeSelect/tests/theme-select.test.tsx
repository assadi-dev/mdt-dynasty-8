import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, test, vi } from "vitest"

const themeState = vi.hoisted(() => ({
  theme: "system" as string | undefined,
  setTheme: vi.fn(),
}))

vi.mock("next-themes", () => ({ useTheme: () => themeState }))

import { ThemeSelect } from "../theme-select"

const trigger = () => screen.getByRole("combobox", { name: "Changer de thème" })

beforeEach(() => {
  vi.resetAllMocks()
  themeState.theme = "system"
})

describe("ThemeSelect", () => {
  test("un bouton à l'icône seule, nommé pour les technologies d'assistance", () => {
    render(<ThemeSelect />)
    expect(trigger()).toBeInTheDocument()
    expect(trigger()).toHaveTextContent("")
  })

  test("l'icône montre le thème choisi", () => {
    const { rerender } = render(<ThemeSelect />)
    expect(trigger().querySelector("svg")).toHaveClass("lucide-monitor")

    themeState.theme = "light"
    rerender(<ThemeSelect />)
    expect(trigger().querySelector("svg")).toHaveClass("lucide-sun")

    themeState.theme = "dark"
    rerender(<ThemeSelect />)
    expect(trigger().querySelector("svg")).toHaveClass("lucide-moon")

    themeState.theme = "dynasty"
    rerender(<ThemeSelect />)
    expect(trigger().querySelector("svg")).toHaveClass("lucide-palette")
  })

  test("propose Système, Clair, Sombre et Dynasty", async () => {
    render(<ThemeSelect />)
    fireEvent.click(trigger())
    const options = await screen.findAllByRole("option")
    expect(options.map((option) => option.textContent)).toEqual([
      "Système",
      "Clair",
      "Sombre",
      "Dynasty",
    ])
  })

  test("la liste a un léger retrait : les choix ne touchent pas son cadre", async () => {
    render(<ThemeSelect />)
    fireEvent.click(trigger())
    const list = await screen.findByRole("listbox")
    expect(list.closest("[data-slot='select-content']")).toHaveClass("p-1.5")
  })

  test("applique le choix", async () => {
    render(<ThemeSelect />)
    fireEvent.click(trigger())
    const dark = await screen.findByRole("option", { name: "Sombre" })
    // Base UI n'accepte un clic que précédé de l'appui sur l'option.
    fireEvent.pointerDown(dark)
    fireEvent.click(dark)
    await waitFor(() => expect(themeState.setTheme).toHaveBeenCalledWith("dark"))
  })

  test("choisir Dynasty l'applique", async () => {
    render(<ThemeSelect />)
    fireEvent.click(trigger())
    const dynasty = await screen.findByRole("option", { name: "Dynasty" })
    fireEvent.pointerDown(dynasty)
    fireEvent.click(dynasty)
    await waitFor(() =>
      expect(themeState.setTheme).toHaveBeenCalledWith("dynasty")
    )
  })

  test("la classe donnée règle le bouton (navbar dorée du catalogue)", () => {
    render(<ThemeSelect className="size-10 text-gold-soft" />)
    expect(trigger()).toHaveClass("size-10", "text-gold-soft")
  })
})
