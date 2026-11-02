import { render, screen, within } from "@testing-library/react"
import { useState } from "react"
import { beforeEach, expect, test, vi } from "vitest"

const navigation = vi.hoisted(() => ({ pathname: "/clients/42" }))

vi.mock("next/navigation", () => ({
  usePathname: () => navigation.pathname,
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}))
vi.mock("@/hooks/use-sign-out", () => ({
  useSignOut: () => ({ signOut: vi.fn(), isSigningOut: false }),
}))

import { APP_PAGES } from "@/core/page-and-routes"

import { DashboardShell } from "../components/dashboard-shell"
import { usePageHeader } from "../hooks/use-page-header"
import type { PageHeader, ShellUser } from "../types/navigation"

const admin: ShellUser = {
  name: "Admin Admin",
  email: "admin@dynasty8.us",
  photoUrl: null,
  roleName: "Admin",
  permissions: [],
}

// Une page qui donne son titre à la topbar, comme la fiche d'un client une fois chargée.
function Page({ header }: { header: PageHeader | null }) {
  usePageHeader(header)
  return <p>Contenu de la page</p>
}

function Toggle({ header }: { header: PageHeader }) {
  const [shown, setShown] = useState(true)
  return (
    <>
      <button type="button" onClick={() => setShown(false)}>
        quitter
      </button>
      {shown ? <Page header={header} /> : null}
    </>
  )
}

function renderShell(page: React.ReactNode) {
  return render(
    <DashboardShell user={admin} defaultOpen>
      {page}
    </DashboardShell>
  )
}

const HEADER: PageHeader = {
  title: "Malick Drake",
  subtitle: "Fiche client",
  parentHref: APP_PAGES.clients.path,
}

beforeEach(() => {
  navigation.pathname = APP_PAGES.client("42").path
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }) as unknown as MediaQueryList
})

// La topbar change de titre par `AnimatePresence` (« wait ») : le nouveau n'est là qu'un instant
// après le rendu, d'où `findBy`.
test("la page donne à la topbar son titre, son sous-titre et un fil d'Ariane cliquable", async () => {
  renderShell(<Page header={HEADER} />)

  expect(
    await screen.findByRole("heading", { level: 1, name: "Malick Drake" })
  ).toBeInTheDocument()
  expect(screen.getByText("Fiche client")).toBeInTheDocument()

  const trail = screen.getByRole("navigation", { name: "Fil d'Ariane" })
  expect(within(trail).getByText("Agence Immobilière")).toBeInTheDocument()
  expect(
    within(trail).getByRole("link", { name: APP_PAGES.clients.label })
  ).toHaveAttribute("href", APP_PAGES.clients.path)
  expect(within(trail).getByText("Malick Drake")).toHaveAttribute(
    "aria-current",
    "page"
  )
})

test("tant que la donnée charge (null), la topbar garde le titre de la route", () => {
  renderShell(<Page header={null} />)

  expect(
    screen.getByRole("heading", { level: 1, name: APP_PAGES.clients.label })
  ).toBeInTheDocument()
  expect(screen.queryByText("Fiche client")).not.toBeInTheDocument()
})

test("quand la page part, la topbar retrouve le titre de la route", async () => {
  renderShell(<Toggle header={HEADER} />)
  expect(
    await screen.findByRole("heading", { level: 1, name: "Malick Drake" })
  ).toBeInTheDocument()

  screen.getByRole("button", { name: "quitter" }).click()

  expect(
    await screen.findByRole("heading", {
      level: 1,
      name: APP_PAGES.clients.label,
    })
  ).toBeInTheDocument()
  expect(screen.queryByText("Fiche client")).not.toBeInTheDocument()
})

test("hors du shell, usePageHeader ne fait rien", () => {
  render(<Page header={HEADER} />)
  expect(screen.getByText("Contenu de la page")).toBeInTheDocument()
})
