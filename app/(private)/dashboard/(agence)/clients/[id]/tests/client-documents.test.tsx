import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { NuqsTestingAdapter } from "nuqs/adapters/testing"
import { beforeEach, describe, expect, test, vi } from "vitest"

vi.mock("next/navigation", () => ({
  usePathname: () => "/clients/mock-client-001",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}))
vi.mock("@/lib/toaster", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() },
}))
vi.mock("../services/client-documents.api", () => ({
  fetchClientDocumentsApi: vi.fn(),
  createClientDocumentApi: vi.fn(),
  removeClientDocumentApi: vi.fn(),
}))
// Le lecteur PDF embarque PDF.js (worker, canevas) : jsdom ne le fait pas tourner. Il a son propre fichier de tests
// (`pdf-viewer.test.tsx`) ; ici on vérifie seulement que l'aperçu le monte avec le bon fichier.
vi.mock("../components/viewer/pdf-viewer", () => ({
  PdfViewer: ({ url, title }: { url: string; title: string }) => (
    <div
      role="region"
      aria-label={`Aperçu du document ${title}`}
      data-url={url}
    />
  ),
}))
// La visionneuse de `react-photo-view` : une fenêtre qui s'ouvre et se ferme, comme la vraie.
vi.mock("react-photo-view", () => ({
  PhotoSlider: ({
    visible,
    images,
    onClose,
    afterClose,
  }: {
    visible: boolean
    images: { key: string; src: string }[]
    onClose: () => void
    afterClose?: () => void
  }) =>
    visible ? (
      <div aria-label="Visionneuse" data-src={images[0]?.src}>
        <button
          type="button"
          onClick={() => {
            onClose()
            afterClose?.()
          }}
        >
          Fermer la visionneuse
        </button>
      </div>
    ) : null,
}))

import { ModalProvider } from "@/components/shared/Modals/modal-provider"
import { CLIENT_DOCUMENT_MAX_SIZE } from "@/features/client-documents/dto/schema"
import type { ClientDocument } from "@/features/client-documents/dto/schema"
import { toast } from "@/lib/toaster"

import { ClientsMock } from "../../mocks/clients.mock"
import { ClientDetailPageClient } from "../components/client-detail-page-client"
import {
  createClientDocumentApi,
  fetchClientDocumentsApi,
  removeClientDocumentApi,
} from "../services/client-documents.api"

const DRAKE = "mock-client-001"
// Le fichier passe par Uppy, qui répond après coup (largement : son premier passage est lent quand toute la
// suite de tests tourne en parallèle).
const INTAKE_TIMEOUT = 5000

const mandat: ClientDocument = {
  id: "doc-1",
  clientId: DRAKE,
  title: "Mandat de perquisition",
  description: "Original chez le notaire.\nSigné le 12/10.",
  originalName: "mandat_perquisition_4598.pdf",
  mimetype: "application/pdf",
  extension: "pdf",
  size: 245 * 1024,
  key: "documents/clients/aaaa.pdf",
  // Une date locale : « 19-09-2026 à 02:18 » quel que soit le fuseau de la machine.
  createdAt: new Date(2026, 8, 19, 2, 18),
}
const facade: ClientDocument = {
  id: "doc-2",
  clientId: DRAKE,
  title: "Photo de la façade",
  description: null,
  originalName: "facade.png",
  mimetype: "image/png",
  extension: "png",
  size: 1240 * 1024,
  key: "documents/clients/bbbb.png",
  createdAt: new Date(2026, 8, 18, 11, 22),
}

const page = (
  items: ClientDocument[],
  extra: Partial<{ total: number; pageCount: number }> = {}
) => ({
  items,
  total: extra.total ?? items.length,
  page: 1,
  pageSize: 5,
  pageCount: extra.pageCount ?? (items.length > 0 ? 1 : 0),
})

// Les fenêtres et les cartes de Base UI réagissent aux événements de pointeur complets.
function click(element: HTMLElement) {
  fireEvent.pointerDown(element)
  fireEvent.mouseDown(element)
  fireEvent.pointerUp(element)
  fireEvent.mouseUp(element)
  fireEvent.click(element)
}

function renderDocuments({
  canUpdateDocuments = true,
  searchParams = "?view=documents",
}: { canUpdateDocuments?: boolean; searchParams?: string } = {}) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <NuqsTestingAdapter hasMemory searchParams={searchParams}>
        <ModalProvider>
          <ClientDetailPageClient
            id={DRAKE}
            canUpdate
            canDelete
            canUpdateDocuments={canUpdateDocuments}
            canReadContracts
            canReadPropertyTypes
          />
        </ModalProvider>
      </NuqsTestingAdapter>
    </QueryClientProvider>
  )
}

const zone = () =>
  screen.getByRole("button", { name: "Cliquez ou glissez vos fichiers ici" })
const fileInput = () =>
  document.querySelector<HTMLInputElement>('input[type="file"]')!
const file = (name: string, type: string, size = 10) =>
  new File([new Uint8Array(size)], name, { type })

async function openAddModal() {
  click(await screen.findByRole("button", { name: "Ajouter un fichier" }))
  return screen.findByRole("dialog")
}

beforeEach(() => {
  ClientsMock.reset()
  vi.clearAllMocks()
  vi.mocked(fetchClientDocumentsApi).mockResolvedValue(page([mandat, facade]))
})

describe("la liste", () => {
  test("chaque carte : titre, nom du fichier, format, taille et date d'envoi ; ni description ni bouton « Supprimer »", async () => {
    renderDocuments()

    const list = await screen.findByRole("list", {
      name: "Documents du client",
    })
    const cards = within(list).getAllByRole("button")
    expect(cards).toHaveLength(2)
    expect(cards[0]).toHaveAccessibleName(
      "Ouvrir le document Mandat de perquisition"
    )
    for (const text of [
      "Mandat de perquisition",
      "mandat_perquisition_4598.pdf",
      "PDF",
      "245 Ko",
      "Uploadé le 19-09-2026 à 02:18",
    ]) {
      expect(within(cards[0]).getByText(text)).toBeInTheDocument()
    }
    expect(within(cards[1]).getByText("PNG")).toBeInTheDocument()
    expect(within(cards[1]).getByText(/1\s240 Ko/)).toBeInTheDocument()
    // La description n'est pas sur la carte : l'aperçu la montre.
    expect(
      screen.queryByText(/Original chez le notaire/)
    ).not.toBeInTheDocument()
  })

  test("la grille est le bento des contrats : large puis étroite, puis étroite puis large", async () => {
    vi.mocked(fetchClientDocumentsApi).mockResolvedValue(
      page([mandat, facade, { ...mandat, id: "doc-3" }])
    )
    renderDocuments()

    const items = (
      await screen.findAllByRole("button", { name: /^Ouvrir le document/ })
    ).map((button) => button.closest("li")!)
    expect(items[0]).toHaveClass("xl:col-span-2", "xl:col-start-1")
    expect(items[1]).toHaveClass("xl:col-start-3")
    expect(items[2]).toHaveClass("xl:col-start-1")
  })

  test("demande la première page, 5 par page, les plus récents d'abord (défaut de l'API)", async () => {
    renderDocuments()
    await screen.findByRole("list", { name: "Documents du client" })

    expect(fetchClientDocumentsApi).toHaveBeenCalledWith(
      DRAKE,
      { page: 1, pageSize: 5, search: "" },
      expect.anything()
    )
  })

  test("aucun document : un état vide", async () => {
    vi.mocked(fetchClientDocumentsApi).mockResolvedValue(page([]))
    renderDocuments()

    expect(await screen.findByText("Aucun document")).toBeInTheDocument()
  })

  test("une erreur de chargement : « Réessayer » relance la requête", async () => {
    vi.mocked(fetchClientDocumentsApi).mockRejectedValueOnce(new Error("x"))
    renderDocuments()

    click(await screen.findByRole("button", { name: "Réessayer" }))

    expect(
      await screen.findByRole("list", { name: "Documents du client" })
    ).toBeInTheDocument()
  })

  test("la recherche part vers l'API ; sans résultat : « Aucun résultat » et un bouton pour l'effacer", async () => {
    renderDocuments()
    await screen.findByRole("list", { name: "Documents du client" })
    vi.mocked(fetchClientDocumentsApi).mockResolvedValue(page([]))

    fireEvent.change(
      screen.getByRole("searchbox", { name: "Rechercher un fichier" }),
      { target: { value: "inconnu" } }
    )

    expect(await screen.findByText("Aucun résultat")).toBeInTheDocument()
    expect(fetchClientDocumentsApi).toHaveBeenLastCalledWith(
      DRAKE,
      { page: 1, pageSize: 5, search: "inconnu" },
      expect.anything()
    )

    vi.mocked(fetchClientDocumentsApi).mockResolvedValue(page([mandat]))
    click(screen.getByRole("button", { name: "Effacer la recherche" }))
    expect(
      await screen.findByRole("list", { name: "Documents du client" })
    ).toBeInTheDocument()
  })

  test("la pagination est celle des documents : « Page 1 sur 2 », puis la page suivante", async () => {
    vi.mocked(fetchClientDocumentsApi).mockResolvedValue(
      page([mandat, facade], { total: 7, pageCount: 2 })
    )
    renderDocuments()

    expect(await screen.findByText("Page 1 sur 2")).toBeInTheDocument()
    click(screen.getByRole("button", { name: "Page suivante" }))

    await waitFor(() =>
      expect(fetchClientDocumentsApi).toHaveBeenLastCalledWith(
        DRAKE,
        expect.objectContaining({ page: 2 }),
        expect.anything()
      )
    )
  })

  test("l'onglet Contrats n'appelle pas l'API des documents", async () => {
    renderDocuments({ searchParams: "" })
    await screen.findByRole("heading", { level: 2, name: "Contrats" })

    expect(fetchClientDocumentsApi).not.toHaveBeenCalled()
  })
})

// Le premier passage d'un fichier par Uppy est lent (il charge ses modules) : plus que le délai par défaut d'un test.
describe("l'ajout", { timeout: 15_000 }, () => {
  // Dépose des fichiers sur la première étape : ils passent par Uppy, qui répond après coup.
  async function choose(...chosen: File[]) {
    fireEvent.change(fileInput(), { target: { files: chosen } })
    for (const { name } of chosen) {
      await screen.findByText(name, {}, { timeout: INTAKE_TIMEOUT })
    }
  }
  // « Suivant » : la validation de l'étape est asynchrone, et l'étape quittée reste dans la page le temps de sa sortie
  // (`StepTransition`). On attend son départ, sinon ses croix « Retirer » sont encore là, puis les champs de la seconde.
  async function next(dialog: HTMLElement) {
    click(within(dialog).getByRole("button", { name: "Suivant" }))
    await waitFor(() =>
      expect(
        screen.queryByRole("button", {
          name: "Cliquez ou glissez vos fichiers ici",
        })
      ).not.toBeInTheDocument()
    )
    return screen.findAllByLabelText("Titre (facultatif)")
  }
  const pdf = (name: string, size = 10) => file(name, "application/pdf", size)

  test("la fenêtre a deux étapes ; la première : la zone de dépôt (formats, 5 Mo, 10 fichiers), ni titre ni description encore", async () => {
    renderDocuments()
    const dialog = await openAddModal()

    expect(
      within(dialog).getByRole("heading", { name: "Ajouter des fichiers" })
    ).toBeInTheDocument()
    const steps = within(dialog).getByRole("navigation", {
      name: "Étapes de l'ajout",
    })
    expect(within(steps).getAllByRole("button")).toHaveLength(2)
    expect(
      within(steps).getByRole("button", { name: "Fichiers" })
    ).toHaveAttribute("aria-current", "step")
    expect(zone()).toBeInTheDocument()
    expect(
      screen.getByText(
        "PNG · JPG · WebP · AVIF · PDF · 5 Mo maximum par fichier · 10 fichiers au plus"
      )
    ).toBeInTheDocument()
    // Plusieurs fichiers d'un coup, et seulement les formats de l'envoi.
    expect(fileInput().multiple).toBe(true)
    expect(fileInput().accept).toBe(
      "image/jpeg, image/png, image/webp, image/avif, application/pdf"
    )
    expect(
      screen.queryByLabelText("Titre (facultatif)")
    ).not.toBeInTheDocument()
    // Pas d'« Annuler » ni de « Retour » : la croix ferme, « Suivant » avance.
    expect(
      within(dialog).queryByRole("button", { name: "Annuler" })
    ).not.toBeInTheDocument()
    expect(
      within(dialog).queryByRole("button", { name: "Retour" })
    ).not.toBeInTheDocument()
  })

  test("« Suivant » sans fichier : « Choisissez au moins un fichier. », on reste sur la première étape", async () => {
    renderDocuments()
    const dialog = await openAddModal()

    click(within(dialog).getByRole("button", { name: "Suivant" }))

    expect(
      await screen.findByText("Choisissez au moins un fichier.")
    ).toBeInTheDocument()
    expect(
      screen.queryByLabelText("Titre (facultatif)")
    ).not.toBeInTheDocument()
  })

  test("plusieurs fichiers d'un coup : la liste, le décompte « N / 10 », une croix par fichier", async () => {
    renderDocuments()
    await openAddModal()

    await choose(
      pdf("mandat.pdf"),
      file("plan.png", "image/png", 2048),
      pdf("bail.pdf")
    )

    expect(screen.getByText("3 / 10 fichiers")).toBeInTheDocument()
    const list = screen.getByRole("list", { name: "Fichiers choisis" })
    expect(within(list).getAllByRole("listitem")).toHaveLength(3)
    expect(screen.getByText("2 Ko · PNG")).toBeInTheDocument()

    click(screen.getByRole("button", { name: "Retirer plan.png" }))
    expect(screen.getByText("2 / 10 fichiers")).toBeInTheDocument()
    expect(screen.queryByText("plan.png")).not.toBeInTheDocument()
  })

  test("« Suivant » : un titre et une description par fichier (le nom du fichier en suggestion), le fichier rappelé sans croix", async () => {
    renderDocuments()
    const dialog = await openAddModal()
    await choose(file("facade_ouest.png", "image/png"), pdf("mandat_4598.pdf"))

    const titles = await next(dialog)

    expect(titles).toHaveLength(2)
    expect(titles[0]).toHaveAttribute("placeholder", "facade_ouest")
    expect(titles[1]).toHaveAttribute("placeholder", "mandat_4598")
    expect(screen.getAllByLabelText("Description (facultative)")).toHaveLength(
      2
    )
    const group = within(dialog).getByRole("group", { name: "mandat_4598.pdf" })
    expect(within(group).getByText("mandat_4598.pdf")).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: /^Retirer / })
    ).not.toBeInTheDocument()
    expect(
      within(dialog).getByRole("button", { name: "Ajouter" })
    ).toBeInTheDocument()
  })

  test("« Retour » revient aux fichiers sans les perdre ; « Suivant » conserve les titres saisis", async () => {
    renderDocuments()
    const dialog = await openAddModal()
    await choose(pdf("a.pdf"), pdf("b.pdf"))
    const [first] = await next(dialog)
    fireEvent.change(first, { target: { value: "Mon titre" } })

    click(within(dialog).getByRole("button", { name: "Retour" }))
    expect(
      await screen.findByRole("button", { name: "Retirer a.pdf" })
    ).toBeInTheDocument()
    expect(screen.getByText("2 / 10 fichiers")).toBeInTheDocument()

    expect((await next(dialog))[0]).toHaveValue("Mon titre")
  })

  test("envoie chaque fichier tel quel, un par un et dans l'ordre, avec son titre et sa description ; toast et fenêtre fermée", async () => {
    vi.mocked(createClientDocumentApi).mockResolvedValue(facade)
    renderDocuments()
    const dialog = await openAddModal()
    const mandatFile = pdf("mandat.pdf", 4096)
    const bailFile = pdf("bail.pdf", 2048)

    await choose(mandatFile, bailFile)
    const titles = await next(dialog)
    fireEvent.change(titles[0], { target: { value: "  Mandat signé  " } })
    fireEvent.change(screen.getAllByLabelText("Description (facultative)")[0], {
      target: { value: "Original chez le notaire" },
    })
    click(within(dialog).getByRole("button", { name: "Ajouter" }))

    await waitFor(() =>
      expect(createClientDocumentApi).toHaveBeenCalledTimes(2)
    )
    expect(createClientDocumentApi).toHaveBeenNthCalledWith(1, {
      clientId: DRAKE,
      file: mandatFile,
      title: "Mandat signé",
      description: "Original chez le notaire",
    })
    expect(createClientDocumentApi).toHaveBeenNthCalledWith(2, {
      clientId: DRAKE,
      file: bailFile,
      title: "",
      description: "",
    })
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({
        title: "2 documents ajoutés.",
      })
    )
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
  })

  test("un seul fichier : « Document ajouté. »", async () => {
    vi.mocked(createClientDocumentApi).mockResolvedValue(facade)
    renderDocuments()
    const dialog = await openAddModal()

    await choose(pdf("a.pdf"))
    await next(dialog)
    click(within(dialog).getByRole("button", { name: "Ajouter" }))

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({ title: "Document ajouté." })
    )
  })

  test("l'ajout recharge la liste des documents", async () => {
    vi.mocked(createClientDocumentApi).mockResolvedValue(facade)
    renderDocuments()
    const dialog = await openAddModal()
    const callsBefore = vi.mocked(fetchClientDocumentsApi).mock.calls.length

    await choose(pdf("a.pdf"))
    await next(dialog)
    click(within(dialog).getByRole("button", { name: "Ajouter" }))

    await waitFor(() =>
      expect(
        vi.mocked(fetchClientDocumentsApi).mock.calls.length
      ).toBeGreaterThan(callsBefore)
    )
  })

  test("un fichier échoue, les autres passent : avertissement, la fenêtre reste avec le seul fichier en échec, qu'on peut renvoyer", async () => {
    vi.mocked(createClientDocumentApi)
      .mockResolvedValueOnce(facade)
      .mockRejectedValueOnce(new Error("boom"))
      .mockResolvedValueOnce(facade)
    renderDocuments()
    const dialog = await openAddModal()
    await choose(pdf("a.pdf"), pdf("b.pdf"), pdf("c.pdf"))
    await next(dialog)

    click(within(dialog).getByRole("button", { name: "Ajouter" }))

    // Les trois fichiers sont tentés : un échec n'arrête pas les suivants.
    await waitFor(() =>
      expect(createClientDocumentApi).toHaveBeenCalledTimes(3)
    )
    await waitFor(() =>
      expect(toast.warning).toHaveBeenCalledWith(
        expect.objectContaining({ title: "2 documents sur 3 ajoutés." })
      )
    )
    // Ne reste que b.pdf, à réessayer.
    const groups = await within(dialog).findAllByRole("group")
    expect(groups).toHaveLength(1)
    expect(groups[0]).toHaveAccessibleName("b.pdf")
    expect(screen.getByRole("dialog")).toBeInTheDocument()

    vi.mocked(createClientDocumentApi).mockResolvedValue(facade)
    click(within(dialog).getByRole("button", { name: "Ajouter" }))
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({ title: "Document ajouté." })
    )
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
  })

  test("tous les fichiers échouent : toast d'erreur, rien n'est retiré de la liste", async () => {
    vi.mocked(createClientDocumentApi).mockRejectedValue(new Error("boom"))
    renderDocuments()
    const dialog = await openAddModal()
    await choose(pdf("a.pdf"), pdf("b.pdf"))
    const [first] = await next(dialog)
    fireEvent.change(first, { target: { value: "Mon titre" } })

    click(within(dialog).getByRole("button", { name: "Ajouter" }))

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        expect.objectContaining({
          title: "Impossible d'ajouter les documents.",
        })
      )
    )
    expect(within(dialog).getAllByRole("group")).toHaveLength(2)
    expect(screen.getAllByLabelText("Titre (facultatif)")[0]).toHaveValue(
      "Mon titre"
    )
  })

  test("10 fichiers au plus : le onzième est refusé avec sa raison, la zone dit que le maximum est atteint", async () => {
    renderDocuments()
    await openAddModal()
    const many = Array.from({ length: 11 }, (_, i) => pdf(`f${i + 1}.pdf`))

    fireEvent.change(fileInput(), { target: { files: many } })

    expect(
      await screen.findByText(
        /f11\.pdf : le maximum de fichiers est atteint\./,
        {},
        { timeout: INTAKE_TIMEOUT }
      )
    ).toBeInTheDocument()
    expect(screen.getByText("10 / 10 fichiers")).toBeInTheDocument()
    const list = screen.getByRole("list", { name: "Fichiers choisis" })
    expect(within(list).getAllByRole("listitem")).toHaveLength(10)
    expect(
      screen.getByRole("button", {
        name: "Cliquez ou glissez vos fichiers ici",
      })
    ).toHaveAttribute("aria-disabled", "true")
    expect(
      screen.getByText(
        "Le maximum est atteint : retirez un fichier pour en ajouter"
      )
    ).toBeInTheDocument()

    // En retirer un rouvre la zone.
    click(screen.getByRole("button", { name: "Retirer f3.pdf" }))
    expect(screen.getByText("9 / 10 fichiers")).toBeInTheDocument()
    expect(zone()).not.toHaveAttribute("aria-disabled")
  })

  test("le même fichier déposé deux fois n'entre qu'une fois : « déjà choisi »", async () => {
    renderDocuments()
    await openAddModal()
    const same = () =>
      new File([new Uint8Array(10)], "a.pdf", {
        type: "application/pdf",
        lastModified: 1_700_000_000_000,
      })

    await choose(same())
    fireEvent.change(fileInput(), { target: { files: [same()] } })

    expect(
      await screen.findByText(
        /a\.pdf : déjà choisi\./,
        {},
        { timeout: INTAKE_TIMEOUT }
      )
    ).toBeInTheDocument()
    expect(screen.getByText("1 / 10 fichier")).toBeInTheDocument()
  })

  test.each([
    [
      "un GIF",
      () => file("anim.gif", "image/gif"),
      /anim\.gif : format non accepté\./,
    ],
    [
      "un tableur",
      () =>
        file(
          "inventaire.xlsx",
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        ),
      /inventaire\.xlsx : format non accepté\./,
    ],
    [
      "un fichier de plus de 5 Mo",
      () => file("gros.pdf", "application/pdf", CLIENT_DOCUMENT_MAX_SIZE + 1),
      /gros\.pdf : dépasse 5 Mo\./,
    ],
  ])(
    "%s : refusé avec sa raison, pas dans la liste, rien n'est envoyé",
    async (_label, make, message) => {
      renderDocuments()
      const dialog = await openAddModal()

      fireEvent.change(fileInput(), { target: { files: [make()] } })

      expect(
        await screen.findByText(message, {}, { timeout: INTAKE_TIMEOUT })
      ).toBeInTheDocument()
      expect(
        screen.queryByRole("list", { name: "Fichiers choisis" })
      ).not.toBeInTheDocument()
      click(within(dialog).getByRole("button", { name: "Suivant" }))
      expect(
        await screen.findByText("Choisissez au moins un fichier.")
      ).toBeInTheDocument()
      expect(createClientDocumentApi).not.toHaveBeenCalled()
    }
  )

  test("un lot mêlé : le PDF valide est pris, le GIF refusé avec sa raison", async () => {
    renderDocuments()
    await openAddModal()

    fireEvent.change(fileInput(), {
      target: { files: [pdf("mandat.pdf"), file("anim.gif", "image/gif")] },
    })

    expect(
      await screen.findByText(
        /anim\.gif : format non accepté\./,
        {},
        { timeout: INTAKE_TIMEOUT }
      )
    ).toBeInTheDocument()
    expect(screen.getByText("mandat.pdf")).toBeInTheDocument()
    expect(screen.getByText("1 / 10 fichier")).toBeInTheDocument()
  })

  test("un fichier refusé, puis un fichier valide : le valide est choisi et la raison du refus disparaît", async () => {
    renderDocuments()
    await openAddModal()

    fireEvent.change(fileInput(), {
      target: {
        files: [
          file("gros.pdf", "application/pdf", CLIENT_DOCUMENT_MAX_SIZE + 1),
        ],
      },
    })
    await screen.findByText(/dépasse 5 Mo/, {}, { timeout: INTAKE_TIMEOUT })
    await choose(pdf("mandat.pdf"))

    expect(screen.queryByText(/dépasse 5 Mo/)).not.toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Retirer mandat.pdf" })
    ).toBeInTheDocument()
  })

  test("un fichier vide : refusé par « Suivant » sous son nom, on reste sur la première étape", async () => {
    renderDocuments()
    const dialog = await openAddModal()
    await choose(pdf("vide.pdf", 0), pdf("ok.pdf"))

    click(within(dialog).getByRole("button", { name: "Suivant" }))

    expect(await screen.findByText("Le fichier est vide.")).toBeInTheDocument()
    expect(
      screen.queryByLabelText("Titre (facultatif)")
    ).not.toBeInTheDocument()
    expect(createClientDocumentApi).not.toHaveBeenCalled()
  })

  test("un titre de plus de 120 caractères est refusé sous le champ", async () => {
    renderDocuments()
    const dialog = await openAddModal()
    await choose(pdf("a.pdf"))
    const [title] = await next(dialog)

    // `maxLength` empêche la saisie au clavier ; la valeur posée par un collage ou un script reste refusée.
    fireEvent.change(title, { target: { value: "x".repeat(121) } })
    click(within(dialog).getByRole("button", { name: "Ajouter" }))

    expect(await screen.findByText(/Trop long/)).toBeInTheDocument()
    expect(createClientDocumentApi).not.toHaveBeenCalled()
  })

  test("un clic à côté ne ferme pas la fenêtre (la saisie ne se perd pas sur un faux clic) ; la croix la ferme", async () => {
    renderDocuments()
    const dialog = await openAddModal()
    await choose(pdf("a.pdf"))

    click(document.body)
    expect(screen.getByRole("dialog")).toBeInTheDocument()
    expect(screen.getByText("a.pdf")).toBeInTheDocument()

    click(within(dialog).getAllByRole("button", { name: "Fermer" })[0])
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
  })

  test("sans le droit : pas de bouton « Ajouter un fichier »", async () => {
    renderDocuments({ canUpdateDocuments: false })
    await screen.findByRole("list", { name: "Documents du client" })

    expect(
      screen.queryByRole("button", { name: "Ajouter un fichier" })
    ).not.toBeInTheDocument()
  })
})

describe("l'aperçu", () => {
  test("un PDF : titre, nom du fichier, taille, date, description et le fichier dans un cadre", async () => {
    renderDocuments()
    click(
      await screen.findByRole("button", {
        name: "Ouvrir le document Mandat de perquisition",
      })
    )

    const dialog = await screen.findByRole("dialog")
    expect(
      within(dialog).getByRole("heading", { name: "Mandat de perquisition" })
    ).toBeInTheDocument()
    expect(
      within(dialog).getByText(
        "mandat_perquisition_4598.pdf · 245 Ko · Uploadé le 19-09-2026 à 02:18"
      )
    ).toBeInTheDocument()
    expect(
      within(dialog).getByText(/Original chez le notaire/)
    ).toBeInTheDocument()
    // Le lecteur PDF reçoit le fichier de la route des médias (chargé à la demande : `findBy`).
    const reader = await within(dialog).findByRole("region", {
      name: "Aperçu du document Mandat de perquisition",
    })
    expect(reader).toHaveAttribute(
      "data-url",
      "/api/v1/media?key=documents%2Fclients%2Faaaa.pdf"
    )
    expect(within(dialog).queryByTitle(/Aperçu du document/)).toBeNull()
  })

  test("un PDF : la fenêtre est plus large que pour une image", async () => {
    renderDocuments()
    click(
      await screen.findByRole("button", {
        name: "Ouvrir le document Mandat de perquisition",
      })
    )
    expect(await screen.findByRole("dialog")).toHaveClass("sm:max-w-3xl")
  })

  test("une image : affichée en entier ; pas de description, pas de bloc description", async () => {
    renderDocuments()
    click(
      await screen.findByRole("button", {
        name: "Ouvrir le document Photo de la façade",
      })
    )

    const dialog = await screen.findByRole("dialog")
    expect(
      within(dialog).getByRole("img", {
        name: "Aperçu du document Photo de la façade",
      })
    ).toHaveAttribute("src", "/api/v1/media?key=documents%2Fclients%2Fbbbb.png")
    expect(within(dialog).queryByText("Description")).not.toBeInTheDocument()
    // Une image ne passe pas par le lecteur PDF, et sa fenêtre garde la taille normale.
    expect(within(dialog).queryByRole("region")).not.toBeInTheDocument()
    expect(dialog).not.toHaveClass("sm:max-w-3xl")
  })

  describe("la visionneuse de l'image", () => {
    async function openImage() {
      renderDocuments()
      click(
        await screen.findByRole("button", {
          name: "Ouvrir le document Photo de la façade",
        })
      )
      const dialog = await screen.findByRole("dialog")
      const zoom = within(dialog).getByRole("button", {
        name: "Agrandir l'image Photo de la façade",
      })
      return { dialog, zoom }
    }

    test("fermée tant qu'on n'a pas cliqué sur l'image ; un clic l'ouvre sur ce fichier", async () => {
      const { zoom } = await openImage()
      expect(screen.queryByLabelText("Visionneuse")).not.toBeInTheDocument()

      click(zoom)

      expect(await screen.findByLabelText("Visionneuse")).toHaveAttribute(
        "data-src",
        "/api/v1/media?key=documents%2Fclients%2Fbbbb.png"
      )
    })

    test("la fermer laisse l'aperçu ouvert et rend le focus à l'image", async () => {
      const { dialog, zoom } = await openImage()
      click(zoom)
      click(
        await screen.findByRole("button", { name: "Fermer la visionneuse" })
      )

      await waitFor(() =>
        expect(screen.queryByLabelText("Visionneuse")).not.toBeInTheDocument()
      )
      expect(dialog).toBeInTheDocument()
      expect(zoom).toHaveFocus()
    })

    test("Échap ferme la visionneuse seulement : la fenêtre d'aperçu reste", async () => {
      const { dialog, zoom } = await openImage()
      click(zoom)
      await screen.findByLabelText("Visionneuse")

      fireEvent.keyDown(document.body, { key: "Escape" })

      await waitFor(() =>
        expect(screen.queryByLabelText("Visionneuse")).not.toBeInTheDocument()
      )
      expect(dialog).toBeInTheDocument()
      expect(
        within(dialog).getByRole("heading", { name: "Photo de la façade" })
      ).toBeInTheDocument()
    })
  })

  test("« Ouvrir dans un onglet » : un lien vers le fichier, dans un nouvel onglet", async () => {
    renderDocuments()
    click(
      await screen.findByRole("button", {
        name: "Ouvrir le document Mandat de perquisition",
      })
    )

    const link = await screen.findByRole("link", {
      name: "Ouvrir dans un onglet",
    })
    expect(link).toHaveAttribute(
      "href",
      "/api/v1/media?key=documents%2Fclients%2Faaaa.pdf"
    )
    expect(link).toHaveAttribute("target", "_blank")
  })

  test("sans le droit, l'aperçu n'a pas de bouton « Supprimer »", async () => {
    renderDocuments({ canUpdateDocuments: false })
    click(
      await screen.findByRole("button", {
        name: "Ouvrir le document Mandat de perquisition",
      })
    )

    const dialog = await screen.findByRole("dialog")
    expect(
      within(dialog).queryByRole("button", { name: "Supprimer" })
    ).not.toBeInTheDocument()
    // La croix de l'en-tête et le bouton du pied : deux « Fermer ».
    expect(
      within(dialog).getAllByRole("button", { name: "Fermer" })
    ).toHaveLength(2)
  })
})

describe("la suppression", () => {
  async function openDeleteConfirmation() {
    click(
      await screen.findByRole("button", {
        name: "Ouvrir le document Mandat de perquisition",
      })
    )
    const preview = await screen.findByRole("dialog")
    click(within(preview).getByRole("button", { name: "Supprimer" }))
    return screen.findByRole("alertdialog")
  }

  test("« Supprimer » demande confirmation, avec le titre et le nom du fichier", async () => {
    renderDocuments()
    const confirmation = await openDeleteConfirmation()

    expect(
      within(confirmation).getByText("Supprimer ce document ?")
    ).toBeInTheDocument()
    expect(
      within(confirmation).getByText("Mandat de perquisition")
    ).toBeInTheDocument()
    expect(
      within(confirmation).getByText("mandat_perquisition_4598.pdf")
    ).toBeInTheDocument()
    expect(removeClientDocumentApi).not.toHaveBeenCalled()
  })

  test("« Annuler » ramène à l'aperçu sans rien supprimer", async () => {
    renderDocuments()
    const confirmation = await openDeleteConfirmation()

    click(within(confirmation).getByRole("button", { name: "Annuler" }))

    expect(
      await screen.findByRole("region", {
        name: "Aperçu du document Mandat de perquisition",
      })
    ).toBeInTheDocument()
    expect(removeClientDocumentApi).not.toHaveBeenCalled()
  })

  test("confirmer supprime, notifie, ferme la fenêtre et recharge la liste", async () => {
    vi.mocked(removeClientDocumentApi).mockResolvedValue(undefined)
    renderDocuments()
    const confirmation = await openDeleteConfirmation()
    const callsBefore = vi.mocked(fetchClientDocumentsApi).mock.calls.length

    click(within(confirmation).getByRole("button", { name: "Supprimer" }))

    await waitFor(() =>
      expect(removeClientDocumentApi).toHaveBeenCalledWith({
        clientId: DRAKE,
        id: "doc-1",
      })
    )
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({
        title: "Document supprimé.",
      })
    )
    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
    )
    expect(
      vi.mocked(fetchClientDocumentsApi).mock.calls.length
    ).toBeGreaterThan(callsBefore)
  })

  test("un échec : toast d'erreur, la confirmation reste ouverte", async () => {
    vi.mocked(removeClientDocumentApi).mockRejectedValue(new Error("boom"))
    renderDocuments()
    const confirmation = await openDeleteConfirmation()

    click(within(confirmation).getByRole("button", { name: "Supprimer" }))

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        expect.objectContaining({
          title: "Impossible de supprimer le document.",
        })
      )
    )
    expect(screen.getByRole("alertdialog")).toBeInTheDocument()
  })
})
