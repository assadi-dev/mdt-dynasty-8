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

// La carte de mode choisie : son libellé.
const checkedMode = () =>
  screen.getByRole("radio", { checked: true }).closest("label")

describe("PropertyStepCommercial : le mode de commercialisation", () => {
  test("trois sections : « Mode de commercialisation », « Prix » puis « Mise en ligne »", () => {
    render(<Harness />)

    expect(
      screen
        .getAllByRole("heading", { level: 3 })
        .map((title) => title.textContent)
    ).toEqual(["Mode de commercialisation", "Prix", "Mise en ligne"])
  })

  test("trois cartes : Location, Vente, Location et vente (choisie par défaut)", () => {
    render(<Harness />)

    expect(
      screen.getByRole("radiogroup", { name: "Mode de commercialisation" })
    ).toBeInTheDocument()
    for (const [label, description] of [
      ["Location", "Loyer uniquement"],
      ["Vente", "Prix de vente uniquement"],
      ["Location et vente", "Les deux prix sont saisis"],
    ]) {
      expect(screen.getByText(label)).toBeInTheDocument()
      expect(screen.getByText(description)).toBeInTheDocument()
    }
    expect(screen.getAllByRole("radio")).toHaveLength(3)
    expect(checkedMode()).toHaveTextContent("Location et vente")
  })

  test("le mode du bien est repris", () => {
    render(<Harness values={{ commercialMode: "sale" }} />)

    expect(checkedMode()).toHaveTextContent("Vente")
  })

  test("choisir une carte change le mode du formulaire", async () => {
    render(<Harness />)

    click(screen.getByText("Vente"))

    await waitFor(() =>
      expect(values()).toMatchObject({ commercialMode: "sale" })
    )
    expect(checkedMode()).toHaveTextContent("Vente")
  })
})

describe("PropertyStepCommercial : les prix", () => {
  test("« Location et vente » : les deux champs sont déverrouillés et obligatoires", () => {
    render(<Harness />)

    for (const field of [rental(), selling()]) {
      expect(field).toBeEnabled()
      expect(field).toHaveAttribute("aria-required", "true")
    }
    expect(screen.getAllByText("*")).toHaveLength(2)
    expect(screen.getAllByText("Entrer la valeur en nombre")).toHaveLength(2)
  })

  test("« Vente » grise le prix de location, qui montre 0 et n'est plus obligatoire", () => {
    render(<Harness values={{ commercialMode: "sale", sellingPrice: 30000 }} />)

    expect(rental()).toBeDisabled()
    expect(rental()).toHaveValue("0")
    expect(rental()).not.toHaveAttribute("aria-required")
    expect(selling()).toBeEnabled()
    expect(selling()).toHaveAttribute("aria-required", "true")
    expect(screen.getAllByText("*")).toHaveLength(1)
  })

  test("« Location » grise le prix de vente, qui montre 0 et n'est plus obligatoire", () => {
    render(<Harness values={{ commercialMode: "rental", rentalPrice: 250 }} />)

    expect(selling()).toBeDisabled()
    expect(selling()).toHaveValue("0")
    expect(selling()).not.toHaveAttribute("aria-required")
    expect(rental()).toBeEnabled()
    expect(screen.getAllByText("*")).toHaveLength(1)
  })

  test("choisir « Vente » puis « Location » puis « Location et vente » déplace le grisage", async () => {
    render(<Harness />)

    click(screen.getByText("Vente"))
    await waitFor(() => expect(rental()).toBeDisabled())
    expect(selling()).toBeEnabled()

    click(screen.getByText("Location"))
    await waitFor(() => expect(selling()).toBeDisabled())
    expect(rental()).toBeEnabled()

    click(screen.getByText("Location et vente"))
    await waitFor(() => expect(rental()).toBeEnabled())
    expect(selling()).toBeEnabled()
  })

  test("un prix grisé garde sa saisie en mémoire : elle revient au déverrouillage", async () => {
    render(<Harness />)
    type(rental(), "250")
    await waitFor(() => expect(values()).toMatchObject({ rentalPrice: 250 }))

    click(screen.getByText("Vente"))
    await waitFor(() => expect(rental()).toBeDisabled())
    expect(rental()).toHaveValue("0")
    expect(values()).toMatchObject({ rentalPrice: 250 })

    click(screen.getByText("Location et vente"))
    await waitFor(() => expect(rental()).toBeEnabled())
    expect(rental()).toHaveValue("250")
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
  test("« Location et vente » sans prix : l'étape est refusée, chaque erreur sous son champ", async () => {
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

  test("« Vente » : le prix de location grisé n'est pas demandé, l'étape passe avec le prix de vente seul", async () => {
    render(<Harness values={{ commercialMode: "sale", sellingPrice: 30000 }} />)

    validate()

    await waitFor(() =>
      expect(screen.getByTestId("valid")).toHaveTextContent("true")
    )
    expect(
      screen.queryByText("Saisissez le prix de location.")
    ).not.toBeInTheDocument()
  })

  test("« Location » : le prix de vente grisé n'est pas demandé, l'étape passe avec le loyer seul", async () => {
    render(<Harness values={{ commercialMode: "rental", rentalPrice: 250 }} />)

    validate()

    await waitFor(() =>
      expect(screen.getByTestId("valid")).toHaveTextContent("true")
    )
  })

  test("« Vente » sans prix de vente : refusée, et seul ce champ-là le dit", async () => {
    render(<Harness values={{ commercialMode: "sale" }} />)

    validate()

    expect(
      await screen.findByText("Saisissez le prix de vente.")
    ).toBeInTheDocument()
    expect(
      screen.queryByText("Saisissez le prix de location.")
    ).not.toBeInTheDocument()
    expect(screen.getByTestId("valid")).toHaveTextContent("false")
  })

  test("griser un prix en erreur efface son message, le rouvrir le montre encore", async () => {
    render(<Harness />)
    validate()
    await screen.findByText("Saisissez le prix de location.")

    click(screen.getByText("Vente"))

    await waitFor(() =>
      expect(
        screen.queryByText("Saisissez le prix de location.")
      ).not.toBeInTheDocument()
    )
    expect(rental()).not.toHaveAttribute("aria-invalid", "true")
    // Le prix de vente, lui, reste demandé.
    expect(screen.getByText("Saisissez le prix de vente.")).toBeInTheDocument()

    click(screen.getByText("Location et vente"))
    expect(
      await screen.findByText("Saisissez le prix de location.")
    ).toBeInTheDocument()
  })

  test("un prix nul ou démesuré est ramené à la borne par le champ (le schéma refuse un 0)", async () => {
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
