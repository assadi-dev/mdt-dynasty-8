import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { beforeEach, describe, expect, test, vi } from "vitest"

const themeState = vi.hoisted(() => ({
  theme: "dynasty" as string | undefined,
  setTheme: vi.fn(),
}))

vi.mock("next-themes", () => ({ useTheme: () => themeState }))
vi.mock("next/navigation", () => ({ usePathname: () => "/dashboard" }))

import { ModalProvider } from "@/components/shared/Modals/modal-provider"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

import { ThemeMenuItem } from "../theme-menu-item"

// Les menus et les fenêtres de Base UI réagissent aux événements de pointeur complets.
function click(element: HTMLElement) {
  fireEvent.pointerDown(element)
  fireEvent.mouseDown(element)
  fireEvent.pointerUp(element)
  fireEvent.mouseUp(element)
  fireEvent.click(element)
}

function renderMenu() {
  return render(
    <ModalProvider>
      <DropdownMenu>
        <DropdownMenuTrigger>Compte</DropdownMenuTrigger>
        <DropdownMenuContent>
          <ThemeMenuItem />
        </DropdownMenuContent>
      </DropdownMenu>
    </ModalProvider>
  )
}

async function openMenuItem() {
  click(screen.getByRole("button", { name: "Compte" }))
  return screen.findByRole("menuitem", { name: "Apparence" })
}

async function openModal() {
  renderMenu()
  click(await openMenuItem())
  return screen.findByRole("dialog")
}

beforeEach(() => {
  vi.resetAllMocks()
  themeState.theme = "dynasty"
})

describe("ThemeMenuItem", () => {
  test("une entrée « Apparence » dont l'icône montre le thème choisi", async () => {
    renderMenu()
    const item = await openMenuItem()
    expect(item.querySelector("svg")).toHaveClass("lucide-palette")
  })

  test("l'icône suit le thème : Sombre, la lune", async () => {
    themeState.theme = "dark"
    renderMenu()
    const item = await openMenuItem()
    expect(item.querySelector("svg")).toHaveClass("lucide-moon")
  })

  test("un clic ouvre la fenêtre « Apparence », avec le thème choisi et « Appliquer »", async () => {
    const dialog = await openModal()
    expect(
      within(dialog).getByRole("heading", { name: "Apparence" })
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole("combobox", { name: /thème/i })
    ).toHaveTextContent("Dynasty")
    expect(
      within(dialog).getByRole("button", { name: "Appliquer" })
    ).toBeInTheDocument()
  })
})

describe("ThemeModal", () => {
  test("choisir un thème ne change rien tant qu'on n'a pas cliqué sur « Appliquer »", async () => {
    const dialog = await openModal()
    click(within(dialog).getByRole("combobox", { name: /thème/i }))
    const dark = await screen.findByRole("option", { name: "Sombre" })
    fireEvent.pointerDown(dark)
    fireEvent.click(dark)

    await waitFor(() =>
      expect(
        within(dialog).getByRole("combobox", { name: /thème/i })
      ).toHaveTextContent("Sombre")
    )
    expect(themeState.setTheme).not.toHaveBeenCalled()
  })

  test("« Appliquer » change le thème et ferme la fenêtre", async () => {
    const dialog = await openModal()
    click(within(dialog).getByRole("combobox", { name: /thème/i }))
    const dark = await screen.findByRole("option", { name: "Sombre" })
    fireEvent.pointerDown(dark)
    fireEvent.click(dark)
    await waitFor(() =>
      expect(
        within(dialog).getByRole("combobox", { name: /thème/i })
      ).toHaveTextContent("Sombre")
    )

    click(within(dialog).getByRole("button", { name: "Appliquer" }))

    await waitFor(() =>
      expect(themeState.setTheme).toHaveBeenCalledWith("dark")
    )
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
  })

  test("sans changement, « Appliquer » garde le thème et ferme la fenêtre", async () => {
    const dialog = await openModal()
    click(within(dialog).getByRole("button", { name: "Appliquer" }))

    await waitFor(() =>
      expect(themeState.setTheme).toHaveBeenCalledWith("dynasty")
    )
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
  })

  test("« Appliquer » prend toute la largeur, sans phrase d'explication sous la liste", async () => {
    const dialog = await openModal()
    expect(
      within(dialog).getByRole("button", { name: "Appliquer" })
    ).toHaveClass("w-full")
    expect(
      within(dialog).queryByText(/le thème de Dynasty 8, celui par défaut/i)
    ).not.toBeInTheDocument()
  })
})
