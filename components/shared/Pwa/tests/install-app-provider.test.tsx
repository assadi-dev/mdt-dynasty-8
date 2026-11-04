import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

const toast = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
  info: vi.fn(),
}))
vi.mock("@/lib/toaster", () => ({ toast }))

import { useInstallApp } from "@/hooks/use-install-app"

import { InstallAppProvider } from "../install-app-provider"

function Probe() {
  const { status, isInstalling, install } = useInstallApp()
  return (
    <>
      <span data-testid="status">{status}</span>
      <span data-testid="installing">{String(isInstalling)}</span>
      <button onClick={install}>installer</button>
    </>
  )
}

const renderProbe = () =>
  render(
    <InstallAppProvider>
      <Probe />
    </InstallAppProvider>
  )

const status = () => screen.getByTestId("status").textContent

// L'évènement que Chrome déclenche une fois au chargement.
function dispatchInstallPrompt(outcome: "accepted" | "dismissed" = "accepted") {
  const prompt = vi.fn().mockResolvedValue(undefined)
  const event = Object.assign(
    new Event("beforeinstallprompt", { cancelable: true }),
    { prompt, userChoice: Promise.resolve({ outcome }) }
  )
  act(() => {
    window.dispatchEvent(event)
  })
  return { event, prompt }
}

// jsdom n'a pas `matchMedia` : `displayMode` choisit le mode d'affichage qui répond.
function stubDisplayMode(displayMode: string | null) {
  window.matchMedia = vi.fn((query: string) => ({
    matches: query === `(display-mode: ${displayMode})`,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  })) as unknown as typeof window.matchMedia
}

beforeEach(() => {
  vi.resetAllMocks()
  stubDisplayMode(null)
})

afterEach(() => {
  vi.restoreAllMocks()
  Reflect.deleteProperty(window, "matchMedia")
})

describe("InstallAppProvider : statut", () => {
  test("sans évènement du navigateur, l'installation n'est pas proposée", () => {
    renderProbe()
    expect(status()).toBe("unavailable")
  })

  test("le navigateur propose l'installation : disponible, et sa bannière est retenue", () => {
    renderProbe()
    const { event } = dispatchInstallPrompt()
    expect(status()).toBe("available")
    // Sans preventDefault, Chrome mobile afficherait sa propre bannière.
    expect(event.defaultPrevented).toBe(true)
  })

  test.each(["standalone", "minimal-ui", "window-controls-overlay"])(
    "app ouverte en mode « %s » : déjà installée",
    (mode) => {
      stubDisplayMode(mode)
      renderProbe()
      expect(status()).toBe("installed")
    }
  )

  test("un onglet en plein écran (F11) n'est pas une app installée", () => {
    stubDisplayMode("fullscreen")
    renderProbe()
    expect(status()).toBe("unavailable")
  })

  test("sur iPhone, pas de bouton : consignes pour Safari", () => {
    vi.spyOn(window.navigator, "userAgent", "get").mockReturnValue(
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Safari/604.1"
    )
    renderProbe()
    expect(status()).toBe("ios")
  })

  test("ajoutée à l'écran d'accueil sur iOS (navigator.standalone) : installée", () => {
    vi.spyOn(window.navigator, "userAgent", "get").mockReturnValue(
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Safari/604.1"
    )
    Object.defineProperty(window.navigator, "standalone", {
      value: true,
      configurable: true,
    })
    renderProbe()
    expect(status()).toBe("installed")
    Reflect.deleteProperty(window.navigator, "standalone")
  })
})

describe("InstallAppProvider : installer", () => {
  test("ouvre la fenêtre du navigateur et, acceptée, passe en « installée »", async () => {
    renderProbe()
    const { prompt } = dispatchInstallPrompt("accepted")
    fireEvent.click(screen.getByRole("button", { name: "installer" }))

    await waitFor(() => expect(status()).toBe("installed"))
    expect(prompt).toHaveBeenCalledTimes(1)
    expect(screen.getByTestId("installing").textContent).toBe("false")
    // Le toast de réussite part de `appinstalled`, pas du clic.
    expect(toast.success).not.toHaveBeenCalled()
  })

  test("refusée dans la fenêtre : message neutre, plus d'installation proposée", async () => {
    renderProbe()
    dispatchInstallPrompt("dismissed")
    fireEvent.click(screen.getByRole("button", { name: "installer" }))

    await waitFor(() => expect(toast.info).toHaveBeenCalledTimes(1))
    expect(toast.info).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Installation annulée" })
    )
    expect(toast.error).not.toHaveBeenCalled()
    // Un évènement ne sert qu'une fois.
    expect(status()).toBe("unavailable")
  })

  test("si prompt() lève : toast d'erreur", async () => {
    renderProbe()
    const { prompt } = dispatchInstallPrompt()
    prompt.mockRejectedValue(new Error("InvalidStateError"))
    fireEvent.click(screen.getByRole("button", { name: "installer" }))

    await waitFor(() => expect(toast.error).toHaveBeenCalledTimes(1))
    expect(toast.error).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Installation impossible" })
    )
    expect(status()).toBe("unavailable")
  })

  test("sans évènement du navigateur, un clic ne fait rien", () => {
    renderProbe()
    fireEvent.click(screen.getByRole("button", { name: "installer" }))
    expect(toast.info).not.toHaveBeenCalled()
    expect(toast.error).not.toHaveBeenCalled()
    expect(status()).toBe("unavailable")
  })

  test("installée depuis le menu du navigateur (appinstalled) : toast et statut", () => {
    renderProbe()
    dispatchInstallPrompt()
    act(() => {
      window.dispatchEvent(new Event("appinstalled"))
    })
    expect(status()).toBe("installed")
    expect(toast.success).toHaveBeenCalledWith(
      expect.objectContaining({ title: "MDT installé" })
    )
  })
})

describe("useInstallApp", () => {
  test("hors d'un InstallAppProvider, le hook lève", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    expect(() => render(<Probe />)).toThrow(/InstallAppProvider/)
    error.mockRestore()
  })
})
