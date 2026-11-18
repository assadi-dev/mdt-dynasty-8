import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { ModalProvider } from "@/components/shared/Modals/modal-provider"
import { PROPERTY } from "@/constants/property"
import type { Property } from "@/features/properties/dto/schema"

import { PropertyForm } from "../components/form/property-form"
import { PropertiesMock } from "../mocks/properties.mock"

vi.mock("next/navigation", () => ({ usePathname: () => "/properties/editor" }))
vi.mock("@/lib/toaster", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}))
vi.mock("@/components/shared/Map/gta-places", () => ({
  findGtaAddress: vi.fn(async () => "Prosperity St, Del Perro"),
}))
vi.mock("@/components/shared/Map/gta-map", () => ({
  GtaMap: () => <div role="img" aria-label="Carte" />,
}))

// Ce test vise le câblage du formulaire : la fenêtre d'attente s'ouvre à l'enregistrement d'un ajout, et
// seulement lui, puis se ferme quand l'ajout est fini. L'envoi des photos et la création sont ceux de
// `use-property-form-create.test.tsx` : ici `usePropertyForm` est remplacé par un enregistrement que le
// test termine à la main, sur un bien déjà complet (pas de saisie des quatre étapes).
const saving = vi.hoisted(() => ({
  save: vi.fn(),
  finish: undefined as (() => void) | undefined,
  // Une photo nouvelle en plus de celles du bien, à la modification.
  withNewPhoto: false,
}))

vi.mock("../hooks/use-property-form", async () => {
  const { useForm } = await import("react-hook-form")
  const { createPropertySchema } =
    await import("@/features/properties/dto/schema")
  const complete = createPropertySchema.parse({
    name: "Studio Del Perro",
    typeId: "type-1",
    categoryId: "category-1",
    tagline: "Studio avec vue sur la plage",
    address: "4 Vespucci Boulevard, Del Perro",
    rentalPrice: 1200,
    salePrice: 350000,
    commercialMode: "both",
    photos: [{ id: "local-1", name: "salon.jpg" }],
  })
  return {
    usePropertyForm: ({
      property,
      onSettled,
    }: {
      property?: { photos: { id: string; name: string }[] }
      onSettled?: () => void
    }) => {
      // Un ajout part de ses photos locales ; une modification, de celles du bien (+ une nouvelle, au besoin).
      const photos = property
        ? [
            ...property.photos,
            ...(saving.withNewPhoto
              ? [{ id: "local-new", name: "neuve.jpg" }]
              : []),
          ]
        : complete.photos
      const form = useForm({ defaultValues: { ...complete, photos } })
      return {
        form,
        isPending: false,
        hasLocalPhotos: (list: { id: string }[]) =>
          list.some(
            (photo) =>
              !property?.photos.some((stored) => stored.id === photo.id)
          ),
        save: async (values: unknown) => {
          saving.save(values)
          await new Promise<void>((resolve) => (saving.finish = resolve))
          onSettled?.()
        },
      }
    },
  }
})

function setup(property?: Property) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <ModalProvider>
        <PropertyForm property={property} onSuccess={vi.fn()} />
      </ModalProvider>
    </QueryClientProvider>
  )
}

const button = (name: string) => screen.getByRole("button", { name })

// L'enregistrement final : le bouton de la barre d'action, le seul `type="submit"`. En modification, « Enregistrer » du haut de la
// page (`SaveButton`, `type="button"`) porte le même nom.
const finalSaveButton = () =>
  waitFor(() => {
    const found = screen
      .getAllByRole("button", { name: PROPERTY.button.save })
      .find((candidate) => candidate.getAttribute("type") === "submit")
    if (!found) throw new Error("« Enregistrer » de la barre d'action absent.")
    return found
  })

// Jusqu'à la dernière étape : « Continuer » ×3, l'étape courante suit.
async function goToLastStep() {
  for (const step of [2, 3, 4]) {
    fireEvent.click(button("Continuer"))
    await screen.findByRole("region", {
      name: new RegExp(`Étape ${step} sur 4`),
    })
  }
}

beforeEach(() => {
  vi.clearAllMocks()
  saving.finish = undefined
  saving.withNewPhoto = false
  PropertiesMock.reset()
})

describe("PropertyForm : la fenêtre d'attente de l'ajout", () => {
  test("« Publier le bien » ouvre une fenêtre sans fermeture pendant l'enregistrement, puis la ferme à sa fin", async () => {
    setup()
    await goToLastStep()
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()

    fireEvent.click(await waitFor(() => button(PROPERTY.button.publish)))

    const dialog = await screen.findByRole("alertdialog", {
      name: PROPERTY.saving.title,
    })
    expect(saving.save).toHaveBeenCalledTimes(1)
    // Elle tient tant que l'enregistrement n'est pas fini.
    fireEvent.keyDown(dialog, { key: "Escape" })
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(screen.getByRole("alertdialog")).toBeInTheDocument()

    saving.finish?.()
    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
    )
  })

  test("une modification sans nouvelle photo n'ouvre aucune fenêtre d'attente : rien à envoyer", async () => {
    const property = await PropertiesMock.get("mock-property-001")
    setup(property)
    await goToLastStep()

    fireEvent.click(await finalSaveButton())

    await waitFor(() => expect(saving.save).toHaveBeenCalledTimes(1))
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
    saving.finish?.()
  })

  test("une modification avec une nouvelle photo ouvre la fenêtre, avec le texte de la mise à jour", async () => {
    saving.withNewPhoto = true
    const property = await PropertiesMock.get("mock-property-001")
    setup(property)
    await goToLastStep()

    fireEvent.click(await finalSaveButton())

    const dialog = await screen.findByRole("alertdialog", {
      name: PROPERTY.saving.title,
    })
    expect(dialog).toHaveAccessibleDescription(
      PROPERTY.saving.descriptionUpdate
    )

    saving.finish?.()
    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
    )
  })
})
