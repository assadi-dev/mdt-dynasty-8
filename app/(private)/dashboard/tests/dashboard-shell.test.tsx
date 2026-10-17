import { fireEvent, render, screen, within } from "@testing-library/react"
import { beforeEach, expect, test, vi } from "vitest"

const navigation = vi.hoisted(() => ({ pathname: "/dashboard" }))
const media = vi.hoisted(() => ({ mobile: false }))

vi.mock("next/navigation", () => ({
  usePathname: () => navigation.pathname,
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}))
vi.mock("@/hooks/use-sign-out", () => ({
  useSignOut: () => ({ signOut: vi.fn(), isSigningOut: false }),
}))

import { DashboardShell } from "../components/dashboard-shell"
import type { ShellUser } from "../types/navigation"

const admin: ShellUser = {
  name: "Admin Admin",
  email: "admin@dynasty8.us",
  roleName: "Admin",
  permissions: ["account:read", "role:read", "employee:read"],
}

function renderShell(user: ShellUser = admin) {
  return render(
    <DashboardShell user={user} defaultOpen>
      <p>Contenu</p>
    </DashboardShell>
  )
}

beforeEach(() => {
  navigation.pathname = "/dashboard"
  media.mobile = false
  window.matchMedia = (query: string) =>
    ({
      matches: media.mobile,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }) as unknown as MediaQueryList
})

test("affiche le titre de la page, la carte du compte et le lien actif", () => {
  renderShell()
  expect(
    screen.getByRole("heading", { level: 1, name: "Tableau de bord" })
  ).toBeInTheDocument()
  const sidebar = screen.getByRole("complementary", {
    name: "Navigation du back-office",
  })
  expect(within(sidebar).getByText("Admin Admin")).toBeInTheDocument()
  expect(within(sidebar).getByText("AA")).toBeInTheDocument()
  expect(screen.getByRole("link", { name: "Tableau de bord" })).toHaveAttribute(
    "aria-current",
    "page"
  )
})

test("le fil d'Ariane n'est pas affiché sur le tableau de bord", () => {
  renderShell()
  expect(screen.queryByRole("navigation", { name: "Fil d'Ariane" })).toBeNull()
})

test("le fil d'Ariane indique le groupe et la page courante", () => {
  navigation.pathname = "/dashboard/roles"
  renderShell()
  const breadcrumb = screen.getByRole("navigation", { name: "Fil d'Ariane" })
  expect(within(breadcrumb).getByText("Administration")).toBeInTheDocument()
  expect(within(breadcrumb).getByText("Rôles & permissions")).toHaveAttribute(
    "aria-current",
    "page"
  )
  expect(
    screen.getByRole("heading", { level: 1, name: "Rôles & permissions" })
  ).toBeInTheDocument()
})

test("le groupe de la page courante est déplié, les autres non", () => {
  navigation.pathname = "/dashboard/roles"
  renderShell()
  const administration = screen.getByRole("button", { name: "Administration" })
  expect(administration).toHaveAttribute("aria-expanded", "true")
  expect(
    screen.getByRole("link", { name: "Rôles & permissions" })
  ).toHaveAttribute("aria-current", "page")
  expect(
    screen.getByRole("button", { name: "Agence Immobilière" })
  ).toHaveAttribute("aria-expanded", "false")
  expect(screen.queryByRole("link", { name: "Galerie" })).toBeNull()
})

test("cliquer sur un groupe le déplie", () => {
  renderShell()
  fireEvent.click(screen.getByRole("button", { name: "Agence Immobilière" }))
  expect(screen.getByRole("link", { name: "Galerie" })).toHaveAttribute(
    "href",
    "/dashboard/galerie"
  )
})

test("sans permission, les liens protégés ne sont pas proposés", () => {
  navigation.pathname = "/dashboard/journal-audit"
  renderShell({ ...admin, permissions: [] })
  expect(
    screen.getByRole("link", { name: "Journal d'audit" })
  ).toBeInTheDocument()
  expect(screen.queryByRole("link", { name: "Comptes" })).toBeNull()
  expect(screen.queryByRole("link", { name: "Rôles & permissions" })).toBeNull()
})

test("mobile : le hamburger ouvre la sidebar en tiroir, la croix la ferme", () => {
  media.mobile = true
  renderShell()
  // Fermé, le tiroir est aria-hidden : jsdom ne lui calcule alors pas de nom accessible.
  const drawer = screen.getByRole("dialog", { hidden: true })
  expect(drawer).toHaveAttribute("aria-label", "Navigation du back-office")
  expect(drawer).toHaveAttribute("aria-hidden", "true")

  fireEvent.click(screen.getByRole("button", { name: "Ouvrir le menu" }))
  expect(drawer).toHaveAttribute("aria-hidden", "false")

  fireEvent.click(
    within(drawer).getByRole("button", { name: "Fermer le menu" })
  )
  expect(drawer).toHaveAttribute("aria-hidden", "true")
})
