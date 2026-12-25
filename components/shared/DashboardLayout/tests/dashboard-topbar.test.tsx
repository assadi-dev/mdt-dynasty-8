import { fireEvent, render, screen, within } from "@testing-library/react"
import { beforeEach, expect, test, vi } from "vitest"

const navigation = vi.hoisted(() => ({ pathname: "/dashboard" }))
const themeState = vi.hoisted(() => ({
  theme: "dynasty" as string | undefined,
  setTheme: vi.fn(),
}))

vi.mock("next/navigation", () => ({
  usePathname: () => navigation.pathname,
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}))
vi.mock("next-themes", () => ({ useTheme: () => themeState }))
vi.mock("@/hooks/use-sign-out", () => ({
  useSignOut: () => ({ signOut: vi.fn(), isSigningOut: false }),
}))

import { APP_PAGES } from "@/core/page-and-routes"

import { DashboardShell } from "../components/dashboard-shell"
import type { ShellUser } from "../types/navigation"

const user: ShellUser = {
  name: "Admin Admin",
  email: "admin@dynasty8.us",
  photoUrl: null,
  roleName: "Admin",
  permissions: ["account:read"],
}

beforeEach(() => {
  navigation.pathname = APP_PAGES.dashboard.path
  themeState.theme = "dynasty"
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }) as unknown as MediaQueryList
})

function renderShell() {
  return render(
    <DashboardShell user={user} defaultOpen>
      <p>Contenu</p>
    </DashboardShell>
  )
}

test("la barre du haut propose le sélecteur de thème, à l'icône du thème choisi", () => {
  renderShell()
  const topbar = screen.getByRole("banner")
  const select = within(topbar).getByRole("combobox", {
    name: "Changer de thème",
  })
  expect(select.querySelector("svg")).toHaveClass("lucide-palette")
})

test("le sélecteur de thème est le dernier élément de la barre, après le titre", () => {
  renderShell()
  const topbar = screen.getByRole("banner")
  const heading = within(topbar).getByRole("heading", { level: 1 })
  const select = within(topbar).getByRole("combobox", {
    name: "Changer de thème",
  })
  expect(
    heading.compareDocumentPosition(select) & Node.DOCUMENT_POSITION_FOLLOWING
  ).toBeTruthy()
})

test("sur mobile le bouton de menu reste le dernier à droite (order-last), les boutons de droite se poussent au bout (ml-auto)", () => {
  renderShell()
  const select = screen.getByRole("combobox", { name: "Changer de thème" })
  expect(select.closest(".ml-auto")).not.toBeNull()
  const menu = screen.getByRole("button", { name: "Replier le menu" })
  expect(menu).toHaveClass("order-last")
  expect(menu).not.toHaveClass("ml-auto")
})

test("le bouton de rechargement, à gauche du thème, recharge la page après 1 s", () => {
  vi.useFakeTimers()
  const reload = vi.fn()
  vi.stubGlobal("location", { ...window.location, reload })
  renderShell()
  const button = screen.getByRole("button", { name: "Recharger la page" })
  const select = screen.getByRole("combobox", { name: "Changer de thème" })
  expect(
    button.compareDocumentPosition(select) & Node.DOCUMENT_POSITION_FOLLOWING
  ).toBeTruthy()
  fireEvent.click(button)
  expect(button).toBeDisabled()
  vi.advanceTimersByTime(999)
  expect(reload).not.toHaveBeenCalled()
  vi.advanceTimersByTime(1)
  expect(reload).toHaveBeenCalledOnce()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

test("le fil d'Ariane est masqué sous `sm` et affiché dès `sm`", () => {
  navigation.pathname = APP_PAGES.roles.path
  renderShell()
  const breadcrumb = screen.getByRole("navigation", { name: "Fil d'Ariane" })
  expect(breadcrumb).toHaveClass("hidden", "sm:block")
})
