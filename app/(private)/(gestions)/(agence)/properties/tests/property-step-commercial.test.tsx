import { zodResolver } from "@hookform/resolvers/zod"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { useState } from "react"
import { useForm, useWatch, type FieldPath } from "react-hook-form"
import { describe, expect, test, vi } from "vitest"

import {
  createPropertySchema,
  type CreateProperty,
  type CreatePropertyDto,
} from "@/features/properties/dto/schema"

import { PropertyStepCommercial } from "../components/form/steps/property-step-commercial"
import { EMPTY_PROPERTY } from "../hooks/use-property-form"
import { PROPERTY_STEPS } from "../types/property-step"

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
      <PropertyStepCommercial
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
              ...PROPERTY_STEPS[2].fields,
            ] as FieldPath<CreatePropertyDto>[])
          )
        }
      >
        Valider l&apos;étape
      </button>
      <output data-testid="valid">{String(isValid)}</output>
      <output data-testid="values">{JSON.stringify(watched)}</output>
    </>
  )
}

const values = () =>
  JSON.parse(screen.getByTestId("values").textContent ?? "{}") as Record<
    string,
    unknown
  >
const validate = () =>
  fireEvent.click(screen.getByRole("button", { name: "Valider l'étape" }))
const rental = () => screen.getByRole("textbox", { name: "Prix de location" })
const selling = () => screen.getByRole("textbox", { name: "Prix de vente" })
const online = () => screen.getByRole("switch", { name: "Mise en ligne" })
const available = () => screen.getByRole("switch", { name: "Bien disponible" })

function type(element: HTMLElement, text: string) {
  fireEvent.change(element, { target: { value: text } })
  fireEvent.blur(element)
}

// Les interrupteurs de Base UI réagissent aux événements de pointeur complets.
function click(element: HTMLElement) {
  fireEvent.pointerDown(element)
  fireEvent.mouseDown(element)
  fireEvent.pointerUp(element)
  fireEvent.mouseUp(element)
  fireEvent.click(element)
}

describe("PropertyStepCommercial : les prix", () => {
  test("deux sections, « Prix » puis « Mise en ligne », sans mode de commercialisation", () => {
    render(<Harness />)

    expect(
      screen
        .getAllByRole("heading", { level: 3 })
        .map((title) => title.textContent)
    ).toEqual(["Prix", "Mise en ligne"])
    expect(screen.queryByText(/mode de commercialisation/i)).toBeNull()
    expect(screen.queryByRole("radio")).toBeNull()
  })

  test("le prix de location et le prix de vente sont tous deux obligatoires", () => {
    render(<Harness />)

    expect(rental()).toHaveAttribute("aria-required", "true")
    expect(selling()).toHaveAttribute("aria-required", "true")
    expect(screen.getAllByText("*")).toHaveLength(2)
    expect(screen.getAllByText("Entrer la valeur en nombre")).toHaveLength(2)
  })

  test("les prix du bien sont repris dans les champs", () => {
    render(<Harness values={{ rentalPrice: 250, sellingPrice: 30000 }} />)

    expect(rental()).toHaveValue("250")
    expect(selling().getAttribute("value")).toMatch(/^30\D?000$/)
  })

  test("la saisie devient un nombre dans le formulaire", async () => {
    render(<Harness />)

    type(rental(), "250")
    type(selling(), "30000")

    await waitFor(() =>
      expect(values()).toMatchObject({ rentalPrice: 250, sellingPrice: 30000 })
    )
  })
})

describe("PropertyStepCommercial : la validation", () => {
  test("sans prix, l'étape est refusée et chaque erreur s'affiche sous son champ", async () => {
    render(<Harness />)

    validate()

    expect(
      await screen.findByText("Saisissez le prix de location.")
    ).toBeInTheDocument()
    expect(screen.getByText("Saisissez le prix de vente.")).toBeInTheDocument()
    expect(screen.getByTestId("valid")).toHaveTextContent("false")
    expect(rental()).toHaveAttribute("aria-invalid", "true")
    expect(selling()).toHaveAttribute("aria-invalid", "true")
  })

  test("un seul prix saisi : l'erreur ne porte que sur l'autre", async () => {
    render(<Harness values={{ rentalPrice: 250 }} />)

    validate()

    expect(
      await screen.findByText("Saisissez le prix de vente.")
    ).toBeInTheDocument()
    expect(
      screen.queryByText("Saisissez le prix de location.")
    ).not.toBeInTheDocument()
    expect(rental()).not.toHaveAttribute("aria-invalid", "true")
    expect(selling()).toHaveAttribute("aria-invalid", "true")
  })

  test("l'erreur disparaît dès que le prix est saisi", async () => {
    render(<Harness values={{ rentalPrice: 250 }} />)
    validate()
    await screen.findByText("Saisissez le prix de vente.")

    type(selling(), "30000")

    await waitFor(() =>
      expect(
        screen.queryByText("Saisissez le prix de vente.")
      ).not.toBeInTheDocument()
    )
  })

  test("les deux prix saisis : l'étape passe, sans autre champ à remplir", async () => {
    render(<Harness values={{ rentalPrice: 250, sellingPrice: 30000 }} />)

    validate()

    await waitFor(() =>
      expect(screen.getByTestId("valid")).toHaveTextContent("true")
    )
  })

  test("un prix nul ou démesuré est ramené à la borne par le champ", async () => {
    render(<Harness values={{ rentalPrice: 250, sellingPrice: 30000 }} />)

    type(rental(), "0")
    type(selling(), "9999999999")

    await waitFor(() =>
      expect(values()).toMatchObject({
        rentalPrice: 1,
        sellingPrice: 2_000_000_000,
      })
    )
  })
})

describe("PropertyStepCommercial : la mise en ligne", () => {
  test("deux interrupteurs, allumés pour un nouveau bien, chacun avec son explication", () => {
    render(<Harness />)

    expect(online()).toBeChecked()
    expect(available()).toBeChecked()
    expect(online()).toHaveAccessibleDescription(
      "Le bien est visible dans le catalogue public dès sa publication"
    )
    expect(available()).toHaveAccessibleDescription(
      "Désactivé : le bien reste visible dans le catalogue, mais on ne peut ni l'acheter ni le louer"
    )
  })

  test("les interrupteurs reflètent le bien : en ligne mais indisponible", () => {
    render(<Harness values={{ isOnline: true, isAvailable: false }} />)

    expect(online()).toBeChecked()
    expect(available()).not.toBeChecked()
  })

  test("couper « Bien disponible » laisse le bien en ligne", async () => {
    render(<Harness />)

    click(available())

    await waitFor(() => expect(available()).not.toBeChecked())
    expect(values()).toMatchObject({ isOnline: true, isAvailable: false })
    expect(online()).toBeChecked()
  })

  test("couper « Mise en ligne » ne change pas la disponibilité, et rien n'est grisé", async () => {
    render(<Harness />)

    click(online())

    await waitFor(() => expect(online()).not.toBeChecked())
    expect(values()).toMatchObject({ isOnline: false, isAvailable: true })
    expect(available()).toBeChecked()
    expect(available()).toBeEnabled()
  })

  test("les interrupteurs ne bloquent jamais l'étape", async () => {
    render(
      <Harness
        values={{
          rentalPrice: 250,
          sellingPrice: 30000,
          isOnline: false,
          isAvailable: false,
        }}
      />
    )

    validate()

    await waitFor(() =>
      expect(screen.getByTestId("valid")).toHaveTextContent("true")
    )
  })
})
