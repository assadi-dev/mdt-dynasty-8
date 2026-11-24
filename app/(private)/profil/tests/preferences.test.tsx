import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, test, vi } from "vitest"

const submitSignOutEverywhere = vi.hoisted(() => vi.fn())
const submitAccountDeletion = vi.hoisted(() => vi.fn())
const router = vi.hoisted(() => ({ replace: vi.fn(), refresh: vi.fn() }))
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }))
const themeState = vi.hoisted(() => ({
  theme: "system" as string | undefined,
  setTheme: vi.fn(),
}))

vi.mock("../services/submit", () => ({
  submitSignOutEverywhere,
  submitAccountDeletion,
}))
vi.mock("next/navigation", () => ({ useRouter: () => router }))
vi.mock("@/lib/toaster", () => ({ toast }))
vi.mock("next-themes", () => ({ useTheme: () => themeState }))
// La carte « Installer le MDT » (`install-app-card.test.tsx`) lit un provider que ce fichier ne monte pas.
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
import { PreferencesPanel } from "../components/preferences/preferences-panel"

const SIGN_IN = "/connexion"

beforeEach(() => {
  vi.resetAllMocks()
  themeState.theme = "system"
})

describe("Apparence", () => {
  test("affiche le thème enregistré et ce qu'il signifie", () => {
    render(<PreferencesPanel isAdmin={false} />)
    expect(screen.getByRole("combobox", { name: "Thème" })).toHaveTextContent(
      "Système"
    )
    expect(
      screen.getByText("Suit le réglage de votre appareil.")
    ).toBeInTheDocument()
  })

  test("reprend le thème sombre choisi", () => {
    themeState.theme = "dark"
    render(<PreferencesPanel isAdmin={false} />)
    expect(screen.getByRole("combobox", { name: "Thème" })).toHaveTextContent(
      "Sombre"
    )
  })

  test("reprend le thème dynasty choisi et ce qu'il signifie", () => {
    themeState.theme = "dynasty"
    render(<PreferencesPanel isAdmin={false} />)
    expect(screen.getByRole("combobox", { name: "Thème" })).toHaveTextContent(
      "Dynasty"
    )
    expect(
      screen.getByText(
        "Ivoire, vert et jaune : le thème de Dynasty 8, celui par défaut."
      )
    ).toBeInTheDocument()
  })

  test("propose Système, Clair, Sombre et Dynasty, et applique le choix", async () => {
    render(<PreferencesPanel isAdmin={false} />)
    fireEvent.click(screen.getByRole("combobox", { name: "Thème" }))
    const options = await screen.findAllByRole("option")
    expect(options.map((option) => option.textContent)).toEqual([
      "Système",
      "Clair",
      "Sombre",
      "Dynasty",
    ])
    // Base UI n'accepte un clic que précédé de l'appui sur l'option.
    const light = screen.getByRole("option", { name: "Clair" })
    fireEvent.pointerDown(light)
    fireEvent.click(light)
    await waitFor(() =>
      expect(themeState.setTheme).toHaveBeenCalledWith("light")
    )
  })
})

describe("Appareils connectés", () => {
  const button = () =>
    screen.getByRole("button", { name: "Se déconnecter de tous les appareils" })

  test("réussite : notification puis retour à la connexion", async () => {
    submitSignOutEverywhere.mockResolvedValue({ ok: true })
    render(<PreferencesPanel isAdmin={false} />)
    fireEvent.click(button())

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith(SIGN_IN))
    expect(router.refresh).toHaveBeenCalled()
    expect(toast.success).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "Vous êtes déconnecté de tous vos appareils",
      })
    )
  })

  test("échec : alerte, on reste connecté sur la page", async () => {
    submitSignOutEverywhere.mockResolvedValue({
      ok: false,
      message: "Votre session a expiré. Reconnectez-vous.",
    })
    render(<PreferencesPanel isAdmin={false} />)
    fireEvent.click(button())

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        expect.objectContaining({
          title: "Déconnexion impossible",
          description: "Votre session a expiré. Reconnectez-vous.",
        })
      )
    )
    expect(router.replace).not.toHaveBeenCalled()
    expect(button()).toBeEnabled()
  })
})

describe("Suppression du compte", () => {
  const open = () =>
    fireEvent.click(
      screen.getAllByRole("button", { name: "Supprimer mon compte" })[0]
    )
  const dialog = () => screen.findByRole("alertdialog")
  const password = () => screen.getByLabelText("Mot de passe actuel")
  const confirm = async () => {
    const modal = await dialog()
    return Array.from(modal.querySelectorAll("button")).find(
      (candidate) => candidate.textContent === "Supprimer mon compte"
    )!
  }

  test("rappelle les conséquences, sans rien supprimer avant la confirmation", async () => {
    render(<PreferencesPanel isAdmin={false} />)
    expect(
      screen.getByText("Cette action est irréversible.")
    ).toBeInTheDocument()
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()

    open()
    expect(await dialog()).toHaveTextContent(
      "Supprimer définitivement votre compte ?"
    )
    expect(submitAccountDeletion).not.toHaveBeenCalled()
  })

  test("la règle du dernier Admin n'est rappelée qu'aux Admins", () => {
    const rule = "Le dernier compte Admin ne peut pas être supprimé."
    const { unmount } = render(<PreferencesPanel isAdmin={false} />)
    expect(screen.queryByText(rule)).not.toBeInTheDocument()
    unmount()

    render(<PreferencesPanel isAdmin />)
    expect(screen.getByText(rule)).toBeInTheDocument()
  })

  test("exige le mot de passe actuel", async () => {
    render(<PreferencesPanel isAdmin={false} />)
    open()
    fireEvent.click(await confirm())

    expect(
      await screen.findByText("Saisissez votre mot de passe actuel.")
    ).toBeInTheDocument()
    expect(submitAccountDeletion).not.toHaveBeenCalled()
  })

  test("Annuler ferme la fenêtre sans rien supprimer", async () => {
    render(<PreferencesPanel isAdmin={false} />)
    open()
    await dialog()
    fireEvent.change(password(), { target: { value: "secret" } })
    fireEvent.click(screen.getByRole("button", { name: "Annuler" }))

    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
    )
    expect(submitAccountDeletion).not.toHaveBeenCalled()

    // La saisie ne survit pas à la fermeture.
    open()
    await dialog()
    expect(password()).toHaveValue("")
  })

  test("réussite : mot de passe envoyé tel quel, notification, retour à la connexion", async () => {
    submitAccountDeletion.mockResolvedValue({ ok: true })
    render(<PreferencesPanel isAdmin={false} />)
    open()
    await dialog()
    fireEvent.change(password(), { target: { value: " mot de passe " } })
    fireEvent.click(await confirm())

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith(SIGN_IN))
    expect(submitAccountDeletion).toHaveBeenCalledWith({
      currentPassword: " mot de passe ",
    })
    expect(router.refresh).toHaveBeenCalled()
    expect(toast.success).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Compte supprimé" })
    )
  })

  test("refus du serveur : alerte, mot de passe vidé, fenêtre ouverte", async () => {
    submitAccountDeletion.mockResolvedValue({
      ok: false,
      message: "Mot de passe actuel incorrect.",
    })
    render(<PreferencesPanel isAdmin={false} />)
    open()
    await dialog()
    fireEvent.change(password(), { target: { value: "faux" } })
    fireEvent.click(await confirm())

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Mot de passe actuel incorrect."
    )
    expect(password()).toHaveValue("")
    expect(router.replace).not.toHaveBeenCalled()
    expect(screen.getByRole("alertdialog")).toBeInTheDocument()
  })
})
