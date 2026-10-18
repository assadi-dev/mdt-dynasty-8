import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, test, vi } from "vitest"

import type { Property } from "@/features/properties/dto/schema"
import { toast } from "@/lib/toaster"

import { PropertyForm } from "../components/form/property-form"
import { PropertiesMock } from "../mocks/properties.mock"
import {
  mockCategoryId,
  mockTypeId,
  PropertyOptionsMock,
} from "../mocks/property-options.mock"

vi.mock("@/lib/toaster", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}))

// Les listes et les interrupteurs de Base UI réagissent aux événements de pointeur complets.
function click(element: HTMLElement) {
  fireEvent.pointerDown(element)
  fireEvent.mouseDown(element)
  fireEvent.pointerUp(element)
  fireEvent.mouseUp(element)
  fireEvent.click(element)
}

// Ouvre une liste, choisit une option, puis attend qu'elle soit refermée : une liste rouverte
// avant sa fermeture complète ignore le clic.
async function choose(trigger: HTMLElement, option: string) {
  click(trigger)
  click(await screen.findByRole("option", { name: option }))
  await waitFor(() =>
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument()
  )
}

const typeSelect = () => screen.getByRole("combobox", { name: "Type de bien" })
const categorySelect = () =>
  screen.getByRole("combobox", { name: "Catégorie (facultative)" })
const submitButton = (name: string) => screen.getByRole("button", { name })

function setup(property?: Property) {
  const onSuccess = vi.fn()
  const onCancel = vi.fn()
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
  render(
    <QueryClientProvider client={queryClient}>
      <PropertyForm
        property={property}
        onSuccess={onSuccess}
        onCancel={onCancel}
      />
    </QueryClientProvider>
  )
  return { onSuccess, onCancel }
}

// Les listes de types et de catégories se chargent après le premier rendu.
const optionsLoaded = () => waitFor(() => expect(typeSelect()).toBeEnabled())

async function fillRequired() {
  await optionsLoaded()
  fireEvent.change(screen.getByLabelText("Nom du bien"), {
    target: { value: "Studio Del Perro" },
  })
  await choose(typeSelect(), "Garage")
  fireEvent.change(screen.getByLabelText("Adresse"), {
    target: { value: "12 Del Perro Beach" },
  })
  fireEvent.change(screen.getByLabelText("Prix ($)"), {
    target: { value: "180000" },
  })
}

beforeEach(() => {
  PropertiesMock.reset()
  vi.clearAllMocks()
})

describe("PropertyForm en création", () => {
  test("tous les champs sont là, vides, et le bouton dit « Ajouter un bien »", async () => {
    setup()
    await optionsLoaded()

    expect(screen.getByLabelText("Nom du bien")).toHaveValue("")
    expect(typeSelect()).toHaveTextContent("Choisir un type")
    expect(categorySelect()).toHaveTextContent("Aucune")
    expect(screen.getByLabelText("Adresse")).toHaveValue("")
    expect(screen.getByLabelText("Description (facultative)")).toHaveValue("")
    expect(screen.getByLabelText("Prix ($)")).toHaveValue("")
    expect(
      screen.getByRole("switch", { name: "Bien publié" })
    ).not.toBeChecked()
    expect(submitButton("Ajouter un bien")).toBeEnabled()
  })

  test("les listes proposent les types dans l'ordre d'affichage et les catégories de A à Z", async () => {
    setup()
    await optionsLoaded()

    click(typeSelect())
    const types = (await screen.findAllByRole("option")).map(
      (option) => option.textContent
    )
    expect(types.slice(0, 3)).toEqual([
      "Appartement",
      "Garage",
      "Décorations Proposées",
    ])
    expect(types).toHaveLength(10)
  })

  test("envoyer à vide affiche les erreurs sous les champs, sans rien créer", async () => {
    const { onSuccess } = setup()
    await optionsLoaded()

    fireEvent.submit(submitButton("Ajouter un bien"))

    // Les messages se déplient (Motion) : on vérifie leur présence, pas leur hauteur.
    expect(
      await screen.findByText("Saisissez le nom du bien.")
    ).toBeInTheDocument()
    expect(screen.getByText("Choisissez un type de bien.")).toBeInTheDocument()
    expect(screen.getByText("Saisissez l'adresse du bien.")).toBeInTheDocument()
    expect(screen.getByText("Saisissez un prix valide.")).toBeInTheDocument()
    expect(screen.getByLabelText("Nom du bien")).toHaveAttribute(
      "aria-invalid",
      "true"
    )
    expect(onSuccess).not.toHaveBeenCalled()
    expect(toast.success).not.toHaveBeenCalled()
  })

  test("le prix n'accepte que des chiffres", async () => {
    setup()
    await optionsLoaded()

    fireEvent.change(screen.getByLabelText("Prix ($)"), {
      target: { value: "12a 3,4$" },
    })

    expect(screen.getByLabelText("Prix ($)")).toHaveValue("1234")
  })

  test("crée le bien : toast, fermeture et bien en « base »", async () => {
    const { onSuccess } = setup()
    await fillRequired()
    await choose(categorySelect(), "Commercial")
    fireEvent.change(screen.getByLabelText("Description (facultative)"), {
      target: { value: "Studio avec vue sur la plage." },
    })
    click(screen.getByRole("switch", { name: "Bien publié" }))
    await waitFor(() =>
      expect(screen.getByRole("switch", { name: "Bien publié" })).toBeChecked()
    )

    fireEvent.submit(submitButton("Ajouter un bien"))

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({ title: "Bien ajouté." })
    )
    expect(onSuccess).toHaveBeenCalledTimes(1)
    expect(await PropertiesMock.get("mock-property-006")).toMatchObject({
      name: "Studio Del Perro",
      typeId: mockTypeId(1),
      // « Commercial » est la deuxième catégorie du mock (rang 1), pas la première de la liste triée.
      categoryId: mockCategoryId(1),
      address: "12 Del Perro Beach",
      description: "Studio avec vue sur la plage.",
      price: 180000,
      isPublished: true,
    })
  })

  test("la catégorie reste facultative : on peut créer sans en choisir", async () => {
    const { onSuccess } = setup()
    await fillRequired()

    fireEvent.submit(submitButton("Ajouter un bien"))

    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1))
    expect((await PropertiesMock.get("mock-property-006")).categoryId).toBe("")
  })

  test("un refus de l'API laisse la saisie en place : toast d'erreur, pas de fermeture", async () => {
    const { onSuccess } = setup()
    await fillRequired()
    const create = vi
      .spyOn(PropertiesMock, "create")
      .mockRejectedValueOnce(new Error("panne"))

    fireEvent.submit(submitButton("Ajouter un bien"))

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: "Impossible d'ajouter le bien.",
        description: undefined,
      })
    )
    expect(onSuccess).not.toHaveBeenCalled()
    expect(screen.getByLabelText("Nom du bien")).toHaveValue("Studio Del Perro")
    create.mockRestore()
  })

  test("Annuler appelle onCancel sans rien enregistrer", async () => {
    const { onCancel, onSuccess } = setup()
    await optionsLoaded()

    click(submitButton("Annuler"))

    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(onSuccess).not.toHaveBeenCalled()
  })

  test("si les listes ne se chargent pas, une alerte propose de réessayer", async () => {
    const listTypes = vi
      .spyOn(PropertyOptionsMock, "listTypes")
      .mockRejectedValueOnce(new Error("panne"))
    setup()

    const alert = await screen.findByRole("alert")
    expect(alert).toHaveTextContent(
      "Impossible de charger les types et catégories de biens."
    )

    click(screen.getByRole("button", { name: "Réessayer" }))

    await waitFor(() =>
      expect(screen.queryByRole("alert")).not.toBeInTheDocument()
    )
    await optionsLoaded()
    listTypes.mockRestore()
  })
})

describe("PropertyForm en modification", () => {
  async function editLoft() {
    const property = await PropertiesMock.get("mock-property-001")
    const handlers = setup(property)
    await optionsLoaded()
    return { property, ...handlers }
  }

  test("reprend le bien ; enregistrer est désactivé tant que rien n'a changé", async () => {
    await editLoft()

    expect(screen.getByLabelText("Nom du bien")).toHaveValue(
      "Loft Vinewood Hills"
    )
    expect(typeSelect()).toHaveTextContent("Appartement")
    expect(categorySelect()).toHaveTextContent("Résidentiel")
    expect(screen.getByLabelText("Adresse")).toHaveValue(
      "3677 Whispymound Drive"
    )
    expect(screen.getByLabelText("Description (facultative)")).toHaveValue(
      "Grand loft lumineux, vue sur les collines."
    )
    expect(screen.getByLabelText("Prix ($)")).toHaveValue("450000")
    expect(screen.getByRole("switch", { name: "Bien publié" })).toBeChecked()
    expect(submitButton("Enregistrer")).toBeDisabled()
    expect(
      screen.queryByRole("button", { name: "Ajouter un bien" })
    ).not.toBeInTheDocument()
  })

  test("enregistre la modification : toast, fermeture, bien mis à jour", async () => {
    const { onSuccess } = await editLoft()

    fireEvent.change(screen.getByLabelText("Prix ($)"), {
      target: { value: "475000" },
    })
    expect(submitButton("Enregistrer")).toBeEnabled()
    fireEvent.submit(submitButton("Enregistrer"))

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({ title: "Bien mis à jour." })
    )
    expect(onSuccess).toHaveBeenCalledTimes(1)
    expect(await PropertiesMock.get("mock-property-001")).toMatchObject({
      price: 475000,
      name: "Loft Vinewood Hills",
    })
  })

  test("« Aucune » retire la catégorie du bien", async () => {
    await editLoft()

    await choose(categorySelect(), "Aucune")
    fireEvent.submit(submitButton("Enregistrer"))

    await waitFor(async () =>
      expect((await PropertiesMock.get("mock-property-001")).categoryId).toBe(
        ""
      )
    )
  })

  test("un bien sans catégorie affiche « Aucune »", async () => {
    const property = await PropertiesMock.get("mock-property-003")
    setup(property)
    await optionsLoaded()

    expect(categorySelect()).toHaveTextContent("Aucune")
    expect(
      screen.getByRole("switch", { name: "Bien publié" })
    ).not.toBeChecked()
  })
})
