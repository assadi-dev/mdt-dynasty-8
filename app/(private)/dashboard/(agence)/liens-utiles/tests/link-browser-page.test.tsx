import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { APP_PAGES } from "@/core/page-and-routes"
import { NotFound } from "@/core/http/http-errors"
import type { Link, LinkFrameStatus } from "@/features/links/dto/schema"

import { LinkBrowserPageClient } from "../[id]/components/link-browser-page-client"
import { fetchLinkApi, fetchLinkFrameApi } from "../services/links.api"

// `useRouter` vient du routeur de Next, absent des tests : `replace` est ce que le navigateur intégré
// appelle pour un lien qui est une page de l'application.
const router = vi.hoisted(() => ({ replace: vi.fn() }))
vi.mock("next/navigation", () => ({ useRouter: () => router }))

vi.mock("../services/links.api", () => ({
  fetchLinkApi: vi.fn(),
  fetchLinkFrameApi: vi.fn(),
}))

const api = {
  link: vi.mocked(fetchLinkApi),
  frame: vi.mocked(fetchLinkFrameApi),
}

const date = new Date("2026-10-23T10:00:00Z")
const link: Link = {
  id: "link-id",
  title: "Procédures de l'agence",
  description: "Vente, location, remise des clés : les étapes",
  url: "https://docs.dynasty8.fr/procedures",
  isPublic: true,
  createdAt: date,
  updatedAt: date,
}

function renderPage() {
  render(
    <QueryClientProvider
      client={
        new QueryClient({
          defaultOptions: { queries: { retry: false, gcTime: 0 } },
        })
      }
    >
      <LinkBrowserPageClient id={link.id} />
    </QueryClientProvider>
  )
}

const showLink = (url: string = link.url) =>
  api.link.mockResolvedValue({ ...link, url })
const frameIs = (status: LinkFrameStatus) =>
  api.frame.mockResolvedValue({ status })

const iframe = () =>
  document.querySelector("iframe") as HTMLIFrameElement | null
const button = (name: string) => screen.getByRole("button", { name })

let back: ReturnType<typeof vi.spyOn>
let forward: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  vi.resetAllMocks()
  back = vi.spyOn(window.history, "back").mockImplementation(() => {})
  forward = vi.spyOn(window.history, "forward").mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe("la page s'affiche", () => {
  beforeEach(() => {
    showLink()
    frameIs("embeddable")
  })

  test("une iframe sur l'adresse du lien, isolée (sandbox sans navigation du haut, sans referrer)", async () => {
    renderPage()

    await waitFor(() => expect(iframe()).not.toBeNull())
    expect(iframe()).toHaveAttribute("src", link.url)
    expect(iframe()).toHaveAttribute("referrerpolicy", "no-referrer")
    const sandbox = iframe()!.getAttribute("sandbox")!.split(" ")
    expect(sandbox).toContain("allow-scripts")
    expect(sandbox).not.toContain("allow-top-navigation")
    expect(sandbox).not.toContain("allow-top-navigation-by-user-activation")
  })

  test("l'adresse est affichée en lecture seule", async () => {
    renderPage()

    const address = await screen.findByRole("textbox", {
      name: "Adresse du lien",
    })
    expect(address).toHaveValue(link.url)
    expect(address).toHaveAttribute("readonly")
  })

  test("« Nouvel onglet » ouvre le lien dans un onglet du navigateur, sans lien vers l'app", async () => {
    renderPage()

    const newTab = await screen.findByRole("link", { name: "Nouvel onglet" })
    expect(newTab).toHaveAttribute("href", link.url)
    expect(newTab).toHaveAttribute("target", "_blank")
    expect(newTab).toHaveAttribute("rel", "noopener noreferrer")
  })

  test("l'infobulle de « Nouvel onglet » dit où le lien s'ouvre", async () => {
    renderPage()

    const newTab = await screen.findByRole("link", { name: "Nouvel onglet" })
    fireEvent.pointerEnter(newTab)
    fireEvent.mouseEnter(newTab)
    fireEvent.focus(newTab)

    expect(
      await screen.findByText(
        "S'ouvre dans un nouvel onglet de votre navigateur"
      )
    ).toBeInTheDocument()
  })

  test("la vérification se fait une fois, par lien", async () => {
    renderPage()

    await waitFor(() => expect(iframe()).not.toBeNull())
    expect(api.frame).toHaveBeenCalledTimes(1)
    expect(api.frame.mock.calls[0][0]).toBe(link.id)
  })
})

describe("Précédent, Suivant et Recharger", () => {
  // La longueur de l'historique de la fenêtre : elle grandit à chaque page que le site y ajoute.
  let historyLength: number

  beforeEach(() => {
    historyLength = 1
    vi.spyOn(window.history, "length", "get").mockImplementation(
      () => historyLength
    )
    showLink()
    frameIs("embeddable")
  })

  async function shown() {
    renderPage()
    await waitFor(() => expect(iframe()).not.toBeNull())
    fireEvent.load(iframe()!)
  }

  // Le site a ajouté une page à l'historique : un chargement de plus de l'`iframe`.
  async function shownWithHistory() {
    await shown()
    fireEvent.load(iframe()!)
    await waitFor(() => expect(button("Précédent")).toBeEnabled())
  }

  test("un site qui n'ajoute rien à l'historique : Précédent et Suivant sont grisés, Recharger actif", async () => {
    await shown()

    expect(button("Précédent")).toBeDisabled()
    expect(button("Suivant")).toBeDisabled()
    expect(button("Recharger")).toBeEnabled()
  })

  test("une page ajoutée sans rechargement (pushState d'une application React) active Précédent", async () => {
    await shown()

    historyLength = 2

    await waitFor(() => expect(button("Précédent")).toBeEnabled(), {
      timeout: 2000,
    })
    expect(button("Suivant")).toBeDisabled()
  })

  test("une navigation qui recharge l'iframe active Précédent", async () => {
    await shown()

    fireEvent.load(iframe()!)

    await waitFor(() => expect(button("Précédent")).toBeEnabled())
  })

  test("Précédent remonte l'historique de la fenêtre, où la navigation du site s'est ajoutée", async () => {
    await shownWithHistory()

    fireEvent.click(button("Précédent"))

    expect(back).toHaveBeenCalledTimes(1)
    expect(button("Suivant")).toBeEnabled()
  })

  test("Suivant avance dans l'historique, puis se désactive", async () => {
    await shownWithHistory()
    fireEvent.click(button("Précédent"))

    fireEvent.click(button("Suivant"))

    expect(forward).toHaveBeenCalledTimes(1)
    expect(button("Suivant")).toBeDisabled()
  })

  test("le chargement que provoque Précédent n'efface pas Suivant", async () => {
    await shownWithHistory()
    fireEvent.click(button("Précédent"))

    fireEvent.load(iframe()!)

    expect(button("Suivant")).toBeEnabled()
  })

  test("un clic dans le site après Précédent efface les pages « devant » : Suivant se désactive", async () => {
    await shownWithHistory()
    fireEvent.click(button("Précédent"))
    const now = Date.now()
    vi.spyOn(Date, "now").mockReturnValue(now + 5000)

    fireEvent.load(iframe()!)

    expect(button("Suivant")).toBeDisabled()
  })

  test("Recharger rouvre l'iframe sur l'adresse du lien, sans historique", async () => {
    await shownWithHistory()
    fireEvent.click(button("Précédent"))
    const before = iframe()

    fireEvent.click(button("Recharger"))

    expect(iframe()).not.toBe(before)
    expect(iframe()).toHaveAttribute("src", link.url)
    expect(button("Précédent")).toBeDisabled()
    expect(button("Suivant")).toBeDisabled()
  })
})

describe("la page ne s'affiche pas", () => {
  test("le serveur vérifie d'abord : « Vérification de la page… », boutons désactivés", async () => {
    showLink()
    api.frame.mockReturnValue(new Promise(() => {}))
    renderPage()

    expect(
      await screen.findByText("Vérification de la page…")
    ).toBeInTheDocument()
    expect(iframe()).toBeNull()
    expect(button("Précédent")).toBeDisabled()
    expect(button("Suivant")).toBeDisabled()
    expect(button("Recharger")).toBeDisabled()
  })

  test("un site qui refuse l'affichage : un message avec son domaine, et « Ouvrir dans un nouvel onglet »", async () => {
    showLink("https://discord.gg/dynasty8")
    frameIs("refused")
    renderPage()

    expect(
      await screen.findByRole("heading", {
        name: "Ce site ne s'affiche pas ici",
      })
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        /discord\.gg refuse d'être affiché dans une autre application/
      )
    ).toBeInTheDocument()
    const open = screen.getByRole("link", {
      name: "Ouvrir dans un nouvel onglet",
    })
    expect(open).toHaveAttribute("href", "https://discord.gg/dynasty8")
    expect(open).toHaveAttribute("target", "_blank")
    expect(iframe()).toBeNull()
    expect(button("Précédent")).toBeDisabled()
  })

  test("une adresse http:// est bloquée sans interroger le serveur", async () => {
    showLink("http://calc.lsbank.us")
    renderPage()

    expect(
      await screen.findByRole("heading", { name: "Adresse non sécurisée" })
    ).toBeInTheDocument()
    expect(
      screen.getByText(/n'ouvre que les adresses en https:\/\//)
    ).toBeInTheDocument()
    expect(iframe()).toBeNull()
    expect(api.frame).not.toHaveBeenCalled()
    expect(
      screen.getByRole("link", { name: "Ouvrir dans un nouvel onglet" })
    ).toHaveAttribute("href", "http://calc.lsbank.us")
    // L'adresse reste lisible, et se montre en rouge avec un cadenas ouvert.
    expect(
      screen.getByRole("textbox", { name: "Adresse du lien" })
    ).toHaveValue("http://calc.lsbank.us")
  })

  test("un site que le serveur n'a pas pu joindre s'essaie quand même", async () => {
    showLink()
    frameIs("unreachable")
    renderPage()

    await waitFor(() => expect(iframe()).not.toBeNull())
    expect(iframe()).toHaveAttribute("src", link.url)
  })

  test("une vérification en échec ne bloque pas la page", async () => {
    showLink()
    api.frame.mockRejectedValue(new Error("panne"))
    renderPage()

    await waitFor(() => expect(iframe()).not.toBeNull())
  })
})

describe("un lien vers une page de l'application", () => {
  const internal = "/properties?category=Appartement&order=desc&limit=25"

  test("le navigateur intégré n'a rien à montrer : il va directement à la page, query comprise", async () => {
    showLink(internal)
    renderPage()

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith(internal))
    expect(router.replace).toHaveBeenCalledTimes(1)
  })

  test("sans iframe, sans vérification du serveur, sans message d'erreur", async () => {
    showLink(internal)
    renderPage()

    await waitFor(() => expect(router.replace).toHaveBeenCalled())
    expect(iframe()).toBeNull()
    expect(api.frame).not.toHaveBeenCalled()
    expect(
      screen.queryByRole("heading", { name: "Adresse non sécurisée" })
    ).not.toBeInTheDocument()
  })

  test("une adresse web ne redirige pas", async () => {
    showLink()
    frameIs("embeddable")
    renderPage()

    await waitFor(() => expect(iframe()).not.toBeNull())
    expect(router.replace).not.toHaveBeenCalled()
  })
})

describe("le lien", () => {
  test("introuvable : un message et le retour à la liste", async () => {
    api.link.mockRejectedValue(new NotFound("Lien introuvable."))
    renderPage()

    expect(await screen.findByText("Lien introuvable")).toBeInTheDocument()
    expect(
      screen.getByRole("link", { name: "Retour aux liens utiles" })
    ).toHaveAttribute("href", APP_PAGES.links.path)
    expect(api.frame).not.toHaveBeenCalled()
  })

  test("une erreur de chargement : « Réessayer » relance la requête", async () => {
    api.link.mockRejectedValueOnce(new Error("réseau"))
    showLink()
    frameIs("embeddable")
    renderPage()

    fireEvent.click(await screen.findByRole("button", { name: "Réessayer" }))

    await waitFor(() => expect(iframe()).not.toBeNull())
  })
})
