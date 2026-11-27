import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { CONSENT } from "@/constants/consent"

import { AutorisationPageClient } from "../components/autorisation-page-client"

const answerConsentApi = vi.hoisted(() => vi.fn())
vi.mock("../services/consent", () => ({ answerConsentApi }))
// Le toast d'erreur passe par le composant de toasts, hors sujet ici.
vi.mock("@/lib/toaster", () => ({ toast: { error: vi.fn() } }))

function renderPage(
  scope: string | undefined,
  canAllow = true,
  canWrite = false
) {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <AutorisationPageClient
        scope={scope}
        canAllow={canAllow}
        canWrite={canWrite}
      />
    </QueryClientProvider>
  )
}

beforeEach(() => {
  answerConsentApi.mockReset()
  answerConsentApi.mockResolvedValue(undefined)
})

describe("page d'autorisation d'un assistant IA", () => {
  test("liste les accès demandés en clair, puis ce que l'accès donne vraiment", () => {
    renderPage("openid profile email")
    expect(screen.getByText(CONSENT.scopes.openid)).toBeInTheDocument()
    expect(screen.getByText(CONSENT.scopes.profile)).toBeInTheDocument()
    expect(screen.getByText(CONSENT.scopes.email)).toBeInTheDocument()
    expect(screen.getByText(CONSENT.data.read)).toBeInTheDocument()
  })

  test("sans droit d'écriture, la page dit qu'aucune modification n'est possible", () => {
    renderPage("openid")
    expect(screen.getByText(CONSENT.data.readOnly)).toBeInTheDocument()
    expect(screen.queryByText(CONSENT.data.write)).not.toBeInTheDocument()
  })

  test("avec le droit d'écriture, la page annonce le changement de statut", () => {
    renderPage("openid", true, true)
    expect(screen.getByText(CONSENT.data.write)).toBeInTheDocument()
    expect(screen.queryByText(CONSENT.data.readOnly)).not.toBeInTheDocument()
  })

  test("un accès inconnu s'affiche tel que demandé, jamais masqué", () => {
    renderPage("openid mcp:ecriture")
    expect(screen.getByText("mcp:ecriture")).toBeInTheDocument()
  })

  test("sans accès demandé, la ligne sur les données reste affichée", () => {
    renderPage(undefined)
    expect(screen.getByText(CONSENT.data.read)).toBeInTheDocument()
  })

  test("« Autoriser » répond oui avec les accès demandés", async () => {
    renderPage("openid profile")
    fireEvent.click(screen.getByRole("button", { name: CONSENT.button.allow }))
    await waitFor(() =>
      expect(answerConsentApi).toHaveBeenCalledWith(true, "openid profile")
    )
  })

  test("« Refuser » répond non", async () => {
    renderPage("openid")
    fireEvent.click(screen.getByRole("button", { name: CONSENT.button.deny }))
    await waitFor(() =>
      expect(answerConsentApi).toHaveBeenCalledWith(false, "openid")
    )
  })

  test("sans mcp:read : le motif, ni liste des accès ni « Autoriser »", () => {
    renderPage("openid profile", false)
    expect(screen.getByRole("alert")).toHaveTextContent(CONSENT.forbidden)
    expect(screen.queryByText(CONSENT.data.read)).not.toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: CONSENT.button.allow })
    ).not.toBeInTheDocument()
  })

  test("sans mcp:read, revenir à l'application répond non", async () => {
    renderPage("openid", false)
    fireEvent.click(screen.getByRole("button", { name: CONSENT.button.back }))
    await waitFor(() =>
      expect(answerConsentApi).toHaveBeenCalledWith(false, "openid")
    )
    expect(answerConsentApi).toHaveBeenCalledTimes(1)
  })

  test("les deux boutons se bloquent pendant la réponse : pas de double clic", async () => {
    answerConsentApi.mockReturnValue(new Promise(() => {}))
    renderPage("openid")
    fireEvent.click(screen.getByRole("button", { name: CONSENT.button.allow }))
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: CONSENT.button.deny })
      ).toBeDisabled()
    )
    expect(
      screen.getByRole("button", { name: CONSENT.button.allow })
    ).toBeDisabled()
  })
})
