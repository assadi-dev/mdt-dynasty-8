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

import { APP_PAGES } from "@/core/page-and-routes"
import { ModalProvider } from "@/components/shared/Modals/modal-provider"
import { LIST } from "@/constants/list"
import { PROPERTY, PROPERTY_FALLBACK_IMAGE } from "@/constants/property"
import { toast } from "@/lib/toaster"

import { PropertiesPageClient } from "../components/properties-page-client"
import { PropertiesMock } from "../mocks/properties.mock"
import { mockCategoryId, mockTypeId } from "../mocks/property-options.mock"
import type { PropertyAbilities } from "../types/property"

const router = vi.hoisted(() => ({ push: vi.fn() }))
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => router,
}))
vi.mock("@/lib/toaster", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}))

const ALL: PropertyAbilities = {
  canCreate: true,
  canUpdate: true,
  canDelete: true,
  canUpdateAvailability: true,
}
const READ_ONLY: PropertyAbilities = {
  canCreate: false,
  canUpdate: false,
  canDelete: false,
  canUpdateAvailability: false,
}

// Le Select, le menu et la case de Base UI réagissent aux événements de pointeur complets.
function press(element: HTMLElement) {
  fireEvent.pointerDown(element)
  fireEvent.mouseDown(element)
  fireEvent.pointerUp(element)
  fireEvent.mouseUp(element)
  fireEvent.click(element)
}

function renderPage({
  abilities = ALL,
  searchParams = "",
}: { abilities?: PropertyAbilities; searchParams?: string } = {}) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  })
  render(
    <QueryClientProvider client={queryClient}>
      <NuqsTestingAdapter hasMemory searchParams={searchParams}>
        <ModalProvider>
          <PropertiesPageClient abilities={abilities} />
        </ModalProvider>
      </NuqsTestingAdapter>
    </QueryClientProvider>
  )
}

// La ligne d'un bien, une fois le tableau chargé.
async function rowOf(name: string) {
  const table = await screen.findByRole("table", { name: PROPERTY.table.label })
  return await waitFor(() => {
    const row = within(table)
      .getAllByRole("row")
      .find((candidate) => within(candidate).queryByText(name))
    if (!row) throw new Error(`ligne « ${name} » absente`)
    return row
  })
}

const toggleOf = async (field: "online" | "available", name: string) =>
  within(await rowOf(name)).getByRole("switch", {
    name: `${PROPERTY.toggle[field].label} : ${name}`,
  })

const idOf = async (name: string) => {
  const { items } = await PropertiesMock.list({ pageSize: 100 })
  const property = items.find((item) => item.name === name)
  if (!property) throw new Error(`bien « ${name} » absent du mock`)
  return property.id
}

// Un bien hors ligne sans photo : on ne peut pas le mettre en ligne. Une création exige une photo ; elle se
// retire ensuite, comme la feature `property-photos` le permet.
async function withoutPhoto(typeId: string | null = mockTypeId(0)) {
  const { id } = await PropertiesMock.create({
    name: "Cabane Sandy",
    typeId,
    categoryId: mockCategoryId(0),
    tagline: "Petite cabane au bord du lac",
    description: "",
    isFurnished: false,
    chestType: "none",
    chestCapacity: null,
    address: "1 Alhambra Drive, Sandy Shores",
    commercialMode: "rental",
    rentalPrice: 100,
    isOnline: false,
    isAvailable: true,
    photos: [{ id: "cabane-photo", name: "cabane.jpg" }],
  })
  await PropertiesMock.clearPhotos(id)
}

beforeEach(() => {
  PropertiesMock.reset()
  vi.clearAllMocks()
})

describe("cellules du tableau", () => {
  test("« Bien » : la vignette de couverture et le nom ; hors ligne, la vignette est atténuée", async () => {
    renderPage()

    const offline = await rowOf("Maison Grapeseed")
    const cover = offline.querySelector("img")
    // La première photo du bien, décorative (le nom est à côté).
    expect(cover).toHaveAttribute("src", expect.stringMatching(/^data:image/))
    expect(cover).toHaveAttribute("alt", "")
    expect(cover?.parentElement).toHaveClass("opacity-45")

    const online = await rowOf("Bureau Downtown")
    expect(online.querySelector("img")?.parentElement).not.toHaveClass(
      "opacity-45"
    )
  })

  test("« Bien » : le nombre de photos sous le nom, au singulier comme au pluriel", async () => {
    await withoutPhoto()
    renderPage()

    const villa = await rowOf("Villa Vespucci Beach")
    expect(within(villa).getByText(PROPERTY.photos.count(3))).toHaveTextContent(
      "3 photos"
    )
    const bureau = await rowOf("Bureau Downtown")
    expect(within(bureau).getByText("1 photo")).toBeInTheDocument()
    const cabane = await rowOf("Cabane Sandy")
    expect(within(cabane).getByText("0 photo")).toBeInTheDocument()
  })

  test("un bien sans photo montre l'image de secours", async () => {
    await withoutPhoto()
    renderPage()

    const row = await rowOf("Cabane Sandy")
    expect(row.querySelector("img")).toHaveAttribute(
      "src",
      PROPERTY_FALLBACK_IMAGE
    )
  })

  test("« Catégorie » est une pastille ; sans type (facultatif), « — » dans la colonne « Type »", async () => {
    await withoutPhoto(null)
    renderPage()

    const villa = await rowOf("Villa Vespucci Beach")
    const pill = await within(villa).findByText("Prestige")
    expect(pill).toHaveClass("rounded-full", "border")

    // Tout bien a une catégorie : la cabane a la sienne (« Résidentiel »), pas la pastille de la villa.
    const cabane = await rowOf("Cabane Sandy")
    expect(within(cabane).getByText("Résidentiel")).toHaveClass("rounded-full")
    expect(within(cabane).queryByText("Prestige")).not.toBeInTheDocument()
    // Pas de type ; pas de prix de vente non plus (location seule) : deux « — » avant l'adresse masquée.
    expect(within(cabane).getAllByText(PROPERTY.noValue)).toHaveLength(2)
  })

  test("les interrupteurs reflètent « Disponible » et « En ligne » de chaque bien", async () => {
    renderPage()

    const maison = await rowOf("Maison Grapeseed")
    expect(
      within(maison).getByRole("switch", {
        name: "En ligne : Maison Grapeseed",
      })
    ).toHaveAttribute("aria-checked", "false")
    expect(
      within(maison).getByRole("switch", {
        name: "Disponible : Maison Grapeseed",
      })
    ).toHaveAttribute("aria-checked", "false")

    const bureau = await rowOf("Bureau Downtown")
    expect(
      within(bureau).getByRole("switch", { name: "En ligne : Bureau Downtown" })
    ).toHaveAttribute("aria-checked", "true")
    expect(
      within(bureau).getByRole("switch", {
        name: "Disponible : Bureau Downtown",
      })
    ).toHaveAttribute("aria-checked", "true")
  })
})

describe("interrupteurs", () => {
  test("mettre un bien en ligne : l'interrupteur bascule, le bien est modifié, le toast le dit", async () => {
    renderPage()

    press(await toggleOf("online", "Maison Grapeseed"))

    await waitFor(async () =>
      expect(await toggleOf("online", "Maison Grapeseed")).toHaveAttribute(
        "aria-checked",
        "true"
      )
    )
    expect(toast.success).toHaveBeenCalledWith({
      title: PROPERTY.toggle.online.on.success,
    })
    const { items } = await PropertiesMock.list({ search: "Grapeseed" })
    expect(items[0]).toMatchObject({ isOnline: true, isAvailable: false })
  })

  test("marquer un bien indisponible ne touche pas à sa mise en ligne", async () => {
    renderPage()

    press(await toggleOf("available", "Bureau Downtown"))

    await waitFor(async () =>
      expect(await toggleOf("available", "Bureau Downtown")).toHaveAttribute(
        "aria-checked",
        "false"
      )
    )
    expect(toast.success).toHaveBeenCalledWith({
      title: PROPERTY.toggle.available.off.success,
    })
    expect(await toggleOf("online", "Bureau Downtown")).toHaveAttribute(
      "aria-checked",
      "true"
    )
  })

  test("mettre en ligne un bien sans photo est refusé : l'interrupteur revient, le toast dit pourquoi", async () => {
    await withoutPhoto()
    renderPage()

    press(await toggleOf("online", "Cabane Sandy"))

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: PROPERTY.error.update,
        description:
          "Ajoutez au moins une photo avant de mettre le bien en ligne.",
      })
    )
    expect(await toggleOf("online", "Cabane Sandy")).toHaveAttribute(
      "aria-checked",
      "false"
    )
    expect(toast.success).not.toHaveBeenCalled()
  })

  test("sous un filtre, un bien qui n'y répond plus quitte la liste", async () => {
    renderPage({ searchParams: "?isOnline=false" })

    press(await toggleOf("online", "Maison Grapeseed"))

    expect(
      await screen.findByText(PROPERTY.list.searchTitle)
    ).toBeInTheDocument()
  })

  test("sans le droit de modifier, les interrupteurs sont grisés", async () => {
    renderPage({ abilities: READ_ONLY })

    const toggle = await toggleOf("online", "Bureau Downtown")
    expect(toggle).toHaveAttribute("data-disabled")
    press(toggle)
    expect(toast.success).not.toHaveBeenCalled()
    expect(toggle).toHaveAttribute("aria-checked", "true")
  })
})

describe("menu de ligne", () => {
  const menuOf = async (name: string) =>
    within(await rowOf(name)).getByRole("button", {
      name: `${LIST.table.actionsFor} ${name}`,
    })

  test("« Modifier » puis « Supprimer » en dernier ; « Modifier » ouvre l'éditeur du bien", async () => {
    renderPage()

    press(await menuOf("Garage Strawberry"))
    const items = await screen.findAllByRole("menuitem")
    expect(items.map((item) => item.textContent)).toEqual([
      PROPERTY.rowAction.edit,
      PROPERTY.rowAction.delete,
    ])

    press(items[0])
    expect(router.push).toHaveBeenCalledWith(
      APP_PAGES.propertyEditor(await idOf("Garage Strawberry")).path
    )
  })

  test("seuls les droits accordés ont leur action ; sans aucun droit, pas de menu", async () => {
    renderPage({ abilities: { ...ALL, canUpdate: false } })
    press(await menuOf("Garage Strawberry"))
    expect(
      (await screen.findAllByRole("menuitem")).map((item) => item.textContent)
    ).toEqual([PROPERTY.rowAction.delete])
  })

  test("sans aucun droit, la colonne d'actions n'existe pas", async () => {
    renderPage({ abilities: READ_ONLY })

    await rowOf("Garage Strawberry")
    expect(
      screen.queryByRole("button", { name: new RegExp(LIST.table.actionsFor) })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole("checkbox", { name: LIST.table.selectPage })
    ).not.toBeInTheDocument()
  })

  test("« Supprimer » demande confirmation, puis retire le bien de la liste", async () => {
    renderPage()

    press(await menuOf("Garage Strawberry"))
    press(
      await screen.findByRole("menuitem", { name: PROPERTY.rowAction.delete })
    )

    const dialog = await screen.findByRole("alertdialog", {
      name: PROPERTY.dialog.deleteTitle,
    })
    expect(within(dialog).getByText("Garage Strawberry")).toBeInTheDocument()
    press(within(dialog).getByRole("button", { name: PROPERTY.button.delete }))

    await waitFor(() =>
      expect(screen.queryByText("Garage Strawberry")).not.toBeInTheDocument()
    )
    expect(toast.success).toHaveBeenCalledWith({
      title: PROPERTY.success.delete,
    })
  })
})

describe("sélection et suppression multiple", () => {
  const check = async (name: string) =>
    press(
      within(await rowOf(name)).getByRole("checkbox", {
        name: `${LIST.table.selectRow} ${name}`,
      })
    )

  test("cocher des biens ouvre la barre d'actions, qui compte la sélection", async () => {
    renderPage()
    expect(screen.queryByText(/sélectionné/)).not.toBeInTheDocument()

    await check("Garage Strawberry")
    expect(await screen.findByText(/1 sélectionné/)).toBeInTheDocument()
    await check("Bureau Downtown")
    expect(await screen.findByText(/2 sélectionnés/)).toBeInTheDocument()
  })

  test("« Supprimer » liste les biens cochés, puis les retire et vide la sélection", async () => {
    renderPage()
    await check("Garage Strawberry")
    await check("Bureau Downtown")

    press(
      await screen.findByRole("button", { name: PROPERTY.button.deleteMany })
    )

    const dialog = await screen.findByRole("alertdialog", {
      name: `${PROPERTY.dialog.deleteManyTitle} 2 biens ?`,
    })
    expect(within(dialog).getByText("Garage Strawberry")).toBeInTheDocument()
    expect(within(dialog).getByText("Bureau Downtown")).toBeInTheDocument()
    press(within(dialog).getByRole("button", { name: PROPERTY.button.delete }))

    await waitFor(() =>
      expect(screen.queryByText("Garage Strawberry")).not.toBeInTheDocument()
    )
    expect(screen.queryByText("Bureau Downtown")).not.toBeInTheDocument()
    expect(screen.getByText("Villa Vespucci Beach")).toBeInTheDocument()
    expect(toast.success).toHaveBeenCalledWith({
      title: PROPERTY.success.deleteMany,
    })
    await waitFor(() =>
      expect(screen.queryByText(/sélectionné/)).not.toBeInTheDocument()
    )
  })

  test("un bien déjà supprimé par un collègue n'empêche pas les autres : avertissement avec la raison", async () => {
    renderPage()
    await check("Garage Strawberry")
    await check("Bureau Downtown")
    press(
      await screen.findByRole("button", { name: PROPERTY.button.deleteMany })
    )
    const dialog = await screen.findByRole("alertdialog")

    // Entre la sélection et la confirmation, un collègue supprime l'un des deux.
    await PropertiesMock.remove(await idOf("Garage Strawberry"))
    press(within(dialog).getByRole("button", { name: PROPERTY.button.delete }))

    await waitFor(() =>
      expect(toast.warning).toHaveBeenCalledWith({
        title: PROPERTY.partial.deleteMany,
        description: "Bien introuvable.",
      })
    )
    expect(screen.queryByText("Bureau Downtown")).not.toBeInTheDocument()
  })

  test("la case de l'en-tête coche toute la page affichée", async () => {
    renderPage()
    await rowOf("Garage Strawberry")

    press(screen.getByRole("checkbox", { name: LIST.table.selectPage }))
    expect(await screen.findByText(/5 sélectionnés/)).toBeInTheDocument()
  })
})

describe("actions groupées : disponibilité et visibilité", () => {
  const NO_PHOTO =
    "Ajoutez au moins une photo avant de mettre le bien en ligne."

  const check = async (name: string) =>
    press(
      within(await rowOf(name)).getByRole("checkbox", {
        name: `${LIST.table.selectRow} ${name}`,
      })
    )

  // Les actions de la barre flottante, dans l'ordre (la croix « Désélectionner » n'a pas de texte).
  const barActions = async () =>
    within(await screen.findByRole("toolbar"))
      .getAllByRole("button")
      .map((button) => button.textContent)
      .filter(Boolean)

  const stateOf = async (name: string) => {
    const { items } = await PropertiesMock.list({ search: name })
    return items[0]
  }

  test("seules les actions qui changent quelque chose s'affichent, la suppression en dernier", async () => {
    renderPage()
    // Garage : indisponible, en ligne. Bureau : disponible, en ligne.
    await check("Garage Strawberry")
    await check("Bureau Downtown")

    expect(await barActions()).toEqual([
      PROPERTY.bulk.makeAvailable,
      PROPERTY.bulk.makeUnavailable,
      PROPERTY.bulk.makeOffline,
      PROPERTY.button.deleteMany,
    ])
  })

  test("« Rendre visible » n'apparaît que s'il y a un bien hors ligne parmi les cochés", async () => {
    renderPage()
    // Maison : hors ligne, indisponible.
    await check("Maison Grapeseed")

    expect(await barActions()).toEqual([
      PROPERTY.bulk.makeAvailable,
      PROPERTY.bulk.makeOnline,
      PROPERTY.button.deleteMany,
    ])
  })

  test("« Rendre disponible » n'envoie que les biens indisponibles, puis vide la sélection", async () => {
    const setAvailable = vi.spyOn(PropertiesMock, "setAvailableMany")
    renderPage()
    await check("Garage Strawberry")
    await check("Bureau Downtown")

    press(
      await screen.findByRole("button", { name: PROPERTY.bulk.makeAvailable })
    )

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({
        title: PROPERTY.bulk.success.available,
      })
    )
    // Bureau l'était déjà : seul Garage part.
    expect(setAvailable).toHaveBeenCalledWith({
      ids: [await idOf("Garage Strawberry")],
      isAvailable: true,
    })
    expect(await stateOf("Garage")).toMatchObject({ isAvailable: true })
    await waitFor(() =>
      expect(screen.queryByText(/sélectionné/)).not.toBeInTheDocument()
    )
    // Le tableau suit : l'interrupteur de Garage est activé.
    await waitFor(async () =>
      expect(await toggleOf("available", "Garage Strawberry")).toHaveAttribute(
        "aria-checked",
        "true"
      )
    )
    setAvailable.mockRestore()
  })

  test("« Rendre indisponible » ne touche pas à la mise en ligne", async () => {
    renderPage()
    await check("Bureau Downtown")
    await check("Loft Vinewood Hills")

    press(
      await screen.findByRole("button", { name: PROPERTY.bulk.makeUnavailable })
    )

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({
        title: PROPERTY.bulk.success.unavailable,
      })
    )
    expect(await stateOf("Bureau")).toMatchObject({
      isAvailable: false,
      isOnline: true,
    })
    expect(await stateOf("Loft")).toMatchObject({
      isAvailable: false,
      isOnline: true,
    })
  })

  test("« Masquer » retire les biens du catalogue", async () => {
    renderPage()
    await check("Garage Strawberry")
    await check("Bureau Downtown")

    press(
      await screen.findByRole("button", { name: PROPERTY.bulk.makeOffline })
    )

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({
        title: PROPERTY.bulk.success.offline,
      })
    )
    expect(await stateOf("Garage")).toMatchObject({ isOnline: false })
    expect(await stateOf("Bureau")).toMatchObject({ isOnline: false })
  })

  test("« Rendre visible » : un bien sans photo est refusé avec sa raison, l'autre passe, la sélection reste", async () => {
    await withoutPhoto()
    renderPage()
    await check("Maison Grapeseed")
    await check("Cabane Sandy")

    press(await screen.findByRole("button", { name: PROPERTY.bulk.makeOnline }))

    await waitFor(() =>
      expect(toast.warning).toHaveBeenCalledWith({
        title: PROPERTY.partial.updateMany,
        description: NO_PHOTO,
      })
    )
    expect(await stateOf("Maison")).toMatchObject({ isOnline: true })
    expect(await stateOf("Cabane")).toMatchObject({ isOnline: false })
    // Un échec, même partiel, garde la sélection pour un nouvel essai.
    expect(screen.getByText(/2 sélectionnés/)).toBeInTheDocument()
  })

  test("« Rendre visible » sur des biens tous refusés : toast d'erreur avec la raison", async () => {
    await withoutPhoto()
    renderPage()
    await check("Cabane Sandy")

    press(await screen.findByRole("button", { name: PROPERTY.bulk.makeOnline }))

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: PROPERTY.error.updateMany,
        description: NO_PHOTO,
      })
    )
    expect(toast.success).not.toHaveBeenCalled()
  })

  test("sans le droit de modifier, seule « Supprimer » reste ; sans celui de supprimer, pas de « Supprimer »", async () => {
    renderPage({
      abilities: { ...ALL, canUpdate: false, canUpdateAvailability: false },
    })
    await check("Garage Strawberry")
    expect(await barActions()).toEqual([PROPERTY.button.deleteMany])
  })

  test("avec le seul droit de changer la disponibilité : « Rendre disponible », ni mise en ligne ni suppression", async () => {
    renderPage({
      abilities: { ...ALL, canUpdate: false, canDelete: false },
    })
    await check("Garage Strawberry")
    expect(await barActions()).toEqual([PROPERTY.bulk.makeAvailable])
  })

  test("avec le seul droit de modifier, les cases et les actions d'état restent, sans « Supprimer »", async () => {
    renderPage({ abilities: { ...ALL, canDelete: false } })
    await check("Garage Strawberry")

    expect(await barActions()).toEqual([
      PROPERTY.bulk.makeAvailable,
      PROPERTY.bulk.makeOffline,
    ])
  })
})
