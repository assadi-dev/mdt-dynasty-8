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
    usePropertyForm: ({ onSettled }: { onSettled?: () => void }) => {
      const form = useForm({ defaultValues: complete })
      return {
        form,
        isPending: false,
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

  test("une modification n'ouvre aucune fenêtre d'attente : elle ne touche pas aux photos", async () => {
    const property = await PropertiesMock.get("mock-property-001")
    setup(property)
    await goToLastStep()

    fireEvent.click(await waitFor(() => button(PROPERTY.button.save)))

    await waitFor(() => expect(saving.save).toHaveBeenCalledTimes(1))
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
    saving.finish?.()
  })
})
