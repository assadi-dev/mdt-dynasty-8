import { zodResolver } from "@hookform/resolvers/zod"
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { useState } from "react"
import { useForm, useWatch, type FieldPath } from "react-hook-form"
import { beforeEach, describe, expect, test, vi } from "vitest"

import {
  createPropertySchema,
  type CreateProperty,
  type CreatePropertyDto,
} from "@/features/properties/dto/schema"

import { PropertyStepPhotos } from "../components/form/steps/property-step-photos"
import { EMPTY_PROPERTY } from "../hooks/use-property-form"
import { PROPERTY_STEPS } from "../types/property-step"

// Swapy lit les positions de la page (absentes de jsdom) : un faux suffit, le glisser-déposer a ses
// tests dans `components/shared/PhotoUploader`.
vi.mock("swapy", () => ({
  createSwapy: vi.fn(() => ({
    onSwapStart: vi.fn(),
    onSwap: vi.fn(),
    onSwapEnd: vi.fn(),
    enable: vi.fn(),
    update: vi.fn(),
    destroy: vi.fn(),
  })),
}))

// L'étape seule, dans le formulaire des quatre étapes : un bouton valide ses champs comme le fait
// « Continuer » (et affiche son verdict), un autre affiche les valeurs du formulaire.
function Harness({ values = {} }: { values?: Partial<CreatePropertyDto> }) {
  const form = useForm<CreatePropertyDto, unknown, CreateProperty>({
    resolver: zodResolver(createPropertySchema),
    mode: "onChange",
    defaultValues: { ...EMPTY_PROPERTY, ...values },
  })
  const watched = useWatch({ control: form.control })
  const [isValid, setIsValid] = useState<boolean | null>(null)
  return (
    <>
      <PropertyStepPhotos
        control={form.control}
        typeOptions={[]}
        categoryOptions={[]}
        isOptionsPending={false}
        isOptionsError={false}
        onRetryOptions={vi.fn()}
      />
      <button
        type="button"
        onClick={async () =>
          setIsValid(
            await form.trigger([
              ...PROPERTY_STEPS[3].fields,
            ] as FieldPath<CreatePropertyDto>[])
          )
        }
      >
        Valider l&apos;étape
      </button>
      <div data-testid="valid">{String(isValid)}</div>
      <div data-testid="values">{JSON.stringify(watched)}</div>
    </>
  )
}

const photos = () =>
  (
    JSON.parse(screen.getByTestId("values").textContent ?? "{}") as {
      photos: { id: string; name?: string; url?: string }[]
    }
  ).photos
const validate = () =>
  fireEvent.click(screen.getByRole("button", { name: "Valider l'étape" }))
const zone = () =>
  screen.getByRole("button", { name: "Cliquez ou glissez vos photos ici" })
const drop = (...files: File[]) =>
  fireEvent.drop(zone(), { dataTransfer: { files } })

function photo(name: string, type = "image/jpeg", size?: number) {
  const file = new File(["x".repeat(8)], name, { type })
  if (size !== undefined) Object.defineProperty(file, "size", { value: size })
  return file
}

let count = 0
beforeEach(() => {
  count = 0
  vi.stubGlobal(
    "URL",
    Object.assign(URL, {
      createObjectURL: vi.fn(() => `blob:test/${++count}`),
      revokeObjectURL: vi.fn(),
    })
  )
})

describe("PropertyStepPhotos", () => {
  test("montre la zone de dépôt de la maquette, sans galerie tant qu'il n'y a pas de photo", () => {
    render(<Harness />)

    expect(
      screen.getByText("Vous pouvez aussi coller vos photos dans la zone")
    ).toBeInTheDocument()
    expect(
      screen.getByText("JPG · PNG · WebP · 800 Ko maximum par photo")
    ).toBeInTheDocument()
    expect(screen.queryByText("Photos du bien")).not.toBeInTheDocument()
  })

  test("des photos déposées entrent dans le champ `photos`, dans l'ordre, avec leur aperçu", async () => {
    render(<Harness />)

    drop(photo("facade.jpg"), photo("salon.png", "image/png"))

    await waitFor(() => expect(photos()).toHaveLength(2))
    expect(photos()).toEqual([
      { id: expect.any(String), name: "facade.jpg", url: "blob:test/1" },
      { id: expect.any(String), name: "salon.png", url: "blob:test/2" },
    ])
    expect(screen.getByText("Photos du bien")).toBeInTheDocument()
    expect(screen.getByText("2 photos")).toBeInTheDocument()
    expect(screen.getByText("· glissez pour réordonner")).toBeInTheDocument()
  })

  test("une photo WebP est acceptée, comme une JPG ou une PNG", async () => {
    render(<Harness />)

    drop(
      photo("facade.webp", "image/webp"),
      photo("salon.jpg"),
      photo("cuisine.png", "image/png")
    )

    await waitFor(() => expect(photos()).toHaveLength(3))
    expect(photos().map((current) => current.name)).toEqual([
      "facade.webp",
      "salon.jpg",
      "cuisine.png",
    ])
    // Aucun refus.
    expect(screen.queryByText(/format refusé/)).not.toBeInTheDocument()
  })

  test("la première photo est la couverture", async () => {
    render(<Harness />)
    drop(photo("a.jpg"), photo("b.jpg"))

    await waitFor(() => expect(photos()).toHaveLength(2))
    const shown = (tile: HTMLElement) =>
      within(tile).getByText("Couverture").classList.contains("inline-flex")
    expect(
      shown(screen.getByRole("group", { name: /Photo 1 sur 2 : a.jpg/ }))
    ).toBe(true)
    expect(
      shown(screen.getByRole("group", { name: /Photo 2 sur 2 : b.jpg/ }))
    ).toBe(false)
  })

  test("sans photo, l'étape est refusée avec le message du schéma, dans un « Empty » sous la zone", async () => {
    render(<Harness />)

    validate()

    await waitFor(() =>
      expect(screen.getByTestId("valid")).toHaveTextContent("false")
    )
    // Dans un composant « Empty » : une icône et le message du schéma.
    const alert = screen.getByRole("alert")
    expect(alert).toHaveAttribute("data-slot", "empty")
    expect(alert).toHaveTextContent("Ajoutez au moins une photo.")
    expect(alert.querySelector("svg")).toBeInTheDocument()
    expect(zone()).toHaveAttribute("data-invalid", "true")
    expect(zone()).toHaveAttribute("aria-describedby", alert.id)
  })

  test("l'erreur disparaît dès qu'une photo est ajoutée", async () => {
    render(<Harness />)
    validate()
    await screen.findByText("Ajoutez au moins une photo.")

    drop(photo("a.jpg"))

    await waitFor(() =>
      expect(
        screen.queryByText("Ajoutez au moins une photo.")
      ).not.toBeInTheDocument()
    )
  })

  test("avec au moins une photo, l'étape est acceptée", async () => {
    render(<Harness values={{ photos: [{ id: "m1", name: "a.jpg" }] }} />)

    validate()

    await waitFor(() =>
      expect(screen.getByTestId("valid")).toHaveTextContent("true")
    )
  })

  test("une photo trop lourde est refusée avec le poids maximum, une bonne passe", async () => {
    render(<Harness />)

    drop(photo("lourde.jpg", "image/jpeg", 900 * 1024), photo("bonne.jpg"))

    expect(
      await screen.findByText("lourde.jpg : dépasse 800 Ko.")
    ).toBeInTheDocument()
    await waitFor(() => expect(photos()).toHaveLength(1))
    expect(photos()[0].name).toBe("bonne.jpg")
  })

  test("la limite est de 800 Ko : 600 Ko (refusé avant) et 800 Ko pile passent, un octet de plus est refusé", async () => {
    render(<Harness />)

    drop(
      photo("moyenne.jpg", "image/jpeg", 600 * 1024),
      photo("limite.webp", "image/webp", 800 * 1024),
      photo("trop.jpg", "image/jpeg", 800 * 1024 + 1)
    )

    expect(
      await screen.findByText("trop.jpg : dépasse 800 Ko.")
    ).toBeInTheDocument()
    await waitFor(() => expect(photos()).toHaveLength(2))
    expect(photos().map((current) => current.name)).toEqual([
      "moyenne.jpg",
      "limite.webp",
    ])
  })

  test("un format refusé dit quels formats passent", async () => {
    render(<Harness />)

    drop(photo("plan.pdf", "application/pdf"))

    expect(
      await screen.findByText(
        "plan.pdf : format refusé, seuls JPG, PNG et WebP passent."
      )
    ).toBeInTheDocument()
    expect(photos()).toEqual([])
  })

  test("retirer une photo la sort du champ", async () => {
    render(<Harness />)
    drop(photo("a.jpg"), photo("b.jpg"))
    await waitFor(() => expect(photos()).toHaveLength(2))

    fireEvent.click(
      screen.getByRole("button", { name: "Retirer la photo a.jpg" })
    )

    // La vignette rétrécit d'abord, la photo sort du champ à la fin de l'animation.
    await waitFor(() => expect(photos().map((p) => p.name)).toEqual(["b.jpg"]))
  })

  test("les photos d'un bien enregistré s'affichent, retirées de l'aperçu local ou non", () => {
    render(
      <Harness
        values={{
          photos: [
            { id: "m1", name: "facade.jpg", url: "https://cdn.example/1.jpg" },
          ],
        }}
      />
    )

    expect(screen.getByText("1 photo")).toBeInTheDocument()
    expect(
      screen.getByRole("group", { name: /Photo 1 sur 1 : facade.jpg/ })
    ).toBeInTheDocument()
  })
})
