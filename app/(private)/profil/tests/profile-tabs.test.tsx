import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { NuqsTestingAdapter, type UrlUpdateEvent } from "nuqs/adapters/testing"
import { beforeEach, expect, test, vi } from "vitest"

import type { EmployeeProfile } from "@/features/employees/dto/schema"

vi.mock("../services/submit", () => ({
  submitPersonalInfo: vi.fn(),
  submitEmailChange: vi.fn(),
  submitPasswordChange: vi.fn(),
}))
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }))
vi.mock("@/lib/toaster", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))
// L'onglet Préférences porte la carte « Installer le MDT », qui lit un provider que ce fichier ne monte pas.
vi.mock("@/hooks/use-install-app", () => ({
  useInstallApp: () => ({
    status: "unavailable",
    isInstalling: false,
    install: vi.fn(),
  }),
}))
// La carte « Jeton MCP » génère par une mutation TanStack Query, que ce fichier ne monte pas (`mcp-token-card.test.tsx`).
vi.mock("../hooks/use-mcp-token-mutation", () => ({
  useMcpTokenMutation: () => ({
    create: {
      mutate: vi.fn(),
      reset: vi.fn(),
      isPending: false,
      data: undefined,
    },
  }),
}))
// Le panneau charge des données : il a ses propres tests.
vi.mock("../components/activities/activities-panel", () => ({
  ActivitiesPanel: ({ userId }: { userId: string }) => (
    <p>Panneau des activités de {userId}</p>
  ),
}))

import { ProfileTabs } from "../components/profile-tabs"

const profile: EmployeeProfile = {
  firstName: "Weston",
  lastName: "Dominic",
  birthDate: "",
  phone: "555-0142",
  grade: "Patron",
  iban: "FR7630006000011234567890189",
  gender: "male",
  sectors: ["Del Perro", "Vinewood"],
  updatedAt: new Date(2026, 8, 28),
}

const MCP_URL = "https://dynasty8.test/api/mcp"

let onUrlUpdate: ReturnType<typeof vi.fn<(event: UrlUpdateEvent) => void>>

function renderTabs(
  searchParams = "",
  canReadActivities = true,
  canReadMcp = true
) {
  return render(
    <NuqsTestingAdapter searchParams={searchParams} onUrlUpdate={onUrlUpdate}>
      <ProfileTabs
        userId="user-id"
        currentEmail="dominic.weston@dynasty8.us"
        profile={profile}
        profileUpdatedLabel="28 sept. 2026"
        passwordAgeLabel="Jamais modifié depuis la création du compte."
        isAdmin={false}
        canReadActivities={canReadActivities}
        canReadMcp={canReadMcp}
        mcpUrl={MCP_URL}
      />
    </NuqsTestingAdapter>
  )
}

beforeEach(() => {
  onUrlUpdate = vi.fn()
})

test("cinq onglets ; « Informations personnelles » est ouvert par défaut", async () => {
  renderTabs()
  const tabs = screen.getAllByRole("tab")
  expect(tabs.map((tab) => tab.textContent)).toEqual([
    "Informations personnelles",
    "Sécurité",
    "Mes activités",
    "Préférences",
    "MCP",
  ])
  expect(
    screen.getByRole("tab", { name: "Informations personnelles" })
  ).toHaveAttribute("aria-selected", "true")
  // Le panneau apparaît en fondu : visible une fois l'animation d'entrée jouée.
  await waitFor(() => expect(screen.getByLabelText("Prénom")).toBeVisible())
})

test("l'onglet de l'URL est ouvert au chargement", async () => {
  renderTabs("?view=securite")
  expect(screen.getByRole("tab", { name: "Sécurité" })).toHaveAttribute(
    "aria-selected",
    "true"
  )
  await waitFor(() =>
    expect(screen.getByLabelText("Nouvelle adresse e-mail")).toBeVisible()
  )
  expect(
    screen.getByLabelText("Confirmer le nouveau mot de passe")
  ).toBeVisible()
})

test("un onglet inconnu dans l'URL retombe sur l'onglet par défaut", () => {
  renderTabs("?view=nimporte")
  expect(
    screen.getByRole("tab", { name: "Informations personnelles" })
  ).toHaveAttribute("aria-selected", "true")
})

test("changer d'onglet écrit `view` dans l'URL", async () => {
  renderTabs()
  fireEvent.click(screen.getByRole("tab", { name: "Sécurité" }))
  // L'onglet change tout de suite ; nuqs écrit l'URL un instant après.
  expect(screen.getByRole("tab", { name: "Sécurité" })).toHaveAttribute(
    "aria-selected",
    "true"
  )
  await waitFor(() => expect(onUrlUpdate).toHaveBeenCalledTimes(1))
  expect(onUrlUpdate.mock.calls[0][0].searchParams.get("view")).toBe("securite")
})

test("revenir à l'onglet par défaut retire `view` de l'URL", async () => {
  renderTabs("?view=securite")
  fireEvent.click(
    screen.getByRole("tab", { name: "Informations personnelles" })
  )
  await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled())
  expect(onUrlUpdate.mock.calls.at(-1)![0].searchParams.has("view")).toBe(false)
})

test("le journal n'est monté qu'à l'ouverture de son onglet", () => {
  renderTabs()
  expect(screen.queryByText(/Panneau des activités/)).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole("tab", { name: "Mes activités" }))
  expect(
    screen.getByText("Panneau des activités de user-id")
  ).toBeInTheDocument()
})

test("changer d'onglet ne perd pas une saisie en cours", () => {
  renderTabs()
  fireEvent.change(screen.getByLabelText("Prénom"), {
    target: { value: "Wes" },
  })
  fireEvent.click(screen.getByRole("tab", { name: "Sécurité" }))
  fireEvent.click(
    screen.getByRole("tab", { name: "Informations personnelles" })
  )
  expect(screen.getByLabelText("Prénom")).toHaveValue("Wes")
})

test("sans audit-log:read, l'onglet « Mes activités » n'existe pas, même demandé par l'URL", () => {
  renderTabs("?view=activites", false)
  expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual([
    "Informations personnelles",
    "Sécurité",
    "Préférences",
    "MCP",
  ])
  expect(screen.queryByText(/Panneau des activités/)).not.toBeInTheDocument()
  expect(
    screen.getByRole("tab", { name: "Informations personnelles" })
  ).toHaveAttribute("aria-selected", "true")
})

test("l'onglet MCP porte la carte du jeton, et seulement lui", () => {
  renderTabs("?view=mcp")
  expect(screen.getByRole("tab", { name: "MCP" })).toHaveAttribute(
    "aria-selected",
    "true"
  )
  expect(screen.getByRole("region", { name: "Jeton MCP" })).toBeInTheDocument()
})

// jsdom ne calcule aucune mise en page : on garde la classe qui empêche le débordement. Sans `grid-cols-1` (`minmax(0, 1fr)`), la colonne
// implicite de la grille s'élargit à la largeur du jeton (qui ne se coupe pas) et la carte sort de l'écran (reproduit dans Chrome :
// 4 295 px dans une fenêtre de 1 100 px).
test("la carte du jeton est dans une colonne à largeur bornée : un jeton long ne la fait pas déborder", () => {
  renderTabs("?view=mcp")
  const grid = screen.getByRole("region", { name: "Jeton MCP" }).parentElement
  expect(grid).toHaveClass("grid", "grid-cols-1")
})

test("l'onglet MCP affiche l'adresse du serveur que la page lui passe", () => {
  renderTabs("?view=mcp")
  expect(screen.getByText(MCP_URL)).toBeInTheDocument()
})

test("la carte du jeton n'est plus dans Préférences, et n'est montée qu'à l'ouverture de l'onglet MCP", () => {
  renderTabs("?view=preferences")
  expect(
    screen.queryByRole("region", { name: "Jeton MCP" })
  ).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole("tab", { name: "MCP" }))
  expect(screen.getByRole("region", { name: "Jeton MCP" })).toBeInTheDocument()
  fireEvent.click(screen.getByRole("tab", { name: "Préférences" }))
  expect(
    screen.queryByRole("region", { name: "Jeton MCP" })
  ).not.toBeInTheDocument()
})

test("sans mcp:read, l'onglet MCP n'existe pas, même demandé par l'URL", () => {
  renderTabs("?view=mcp", true, false)
  expect(screen.queryByRole("tab", { name: "MCP" })).not.toBeInTheDocument()
  expect(
    screen.queryByRole("region", { name: "Jeton MCP" })
  ).not.toBeInTheDocument()
  expect(screen.queryByText(MCP_URL)).not.toBeInTheDocument()
  expect(
    screen.getByRole("tab", { name: "Informations personnelles" })
  ).toHaveAttribute("aria-selected", "true")
})

test("l'onglet MCP ne dépend pas d'audit-log:read, et écrit `view=mcp` dans l'URL", async () => {
  renderTabs("", false)
  fireEvent.click(screen.getByRole("tab", { name: "MCP" }))
  await waitFor(() => expect(onUrlUpdate).toHaveBeenCalledTimes(1))
  expect(onUrlUpdate.mock.calls[0][0].searchParams.get("view")).toBe("mcp")
})
