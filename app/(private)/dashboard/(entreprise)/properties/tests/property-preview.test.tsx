import { render, screen, within } from "@testing-library/react"
import { useForm } from "react-hook-form"
import { describe, expect, test } from "vitest"

import type { CreatePropertyDto } from "@/features/properties/dto/schema"

import { PropertyPreview } from "../components/form/property-preview"
import { EMPTY_PROPERTY } from "../hooks/use-property-form"

const TYPES = [
  { value: "type-apartment", label: "Appartement" },
  { value: "type-garage", label: "Garage" },
]

function Harness({
  values = {},
  completion = [false, false, false, false],
}: {
  values?: Partial<CreatePropertyDto>
  completion?: boolean[]
}) {
  const form = useForm<CreatePropertyDto>({
    defaultValues: { ...EMPTY_PROPERTY, ...values },
  })
  return (
    <PropertyPreview
      control={form.control}
      typeOptions={TYPES}
      completion={completion}
    />
  )
}

const preview = () =>
  screen.getByRole("complementary", { name: "Aperçu de la fiche" })

describe("PropertyPreview : la carte", () => {
  test("sans rien de saisi : nom attendu, emplacement de photo vide, seule la pastille « Disponible »", () => {
    render(<Harness />)

    expect(within(preview()).getByText("Nom du bien")).toBeInTheDocument()
    expect(
      within(preview()).getByText("Photo de couverture — étape 4")
    ).toBeInTheDocument()
    expect(within(preview()).getByText("Disponible")).toBeInTheDocument()
    expect(within(preview()).queryByText("Meublé")).not.toBeInTheDocument()
    expect(within(preview()).getByText("Catalogue")).toBeInTheDocument()
  })

  test("montre le nom, « type · secteur » et les pastilles du bien", () => {
    render(
      <Harness
        values={{
          name: "Villa Vespucci Beach",
          typeId: "type-apartment",
          address: "4 Vespucci Boulevard, Del Perro",
          isFurnished: true,
          isAvailable: true,
        }}
      />
    )

    expect(
      within(preview()).getByText("Villa Vespucci Beach")
    ).toBeInTheDocument()
    expect(
      within(preview()).getByText("Appartement · Del Perro")
    ).toBeInTheDocument()
    expect(within(preview()).getByText("Meublé")).toBeInTheDocument()
    expect(within(preview()).getByText("Disponible")).toBeInTheDocument()
  })

  test("sans virgule, l'adresse tapée à la main s'affiche entière", () => {
    render(
      <Harness
        values={{ typeId: "type-garage", address: "1120 Strawberry Avenue" }}
      />
    )

    expect(
      within(preview()).getByText("Garage · 1120 Strawberry Avenue")
    ).toBeInTheDocument()
  })

  test("sans type ni adresse, pas de ligne vide", () => {
    render(<Harness values={{ typeId: "", address: "  " }} />)

    expect(within(preview()).queryByText(/·/)).not.toBeInTheDocument()
  })

  test("un bien indisponible n'a pas la pastille « Disponible »", () => {
    render(<Harness values={{ isAvailable: false }} />)

    expect(within(preview()).queryByText("Disponible")).not.toBeInTheDocument()
  })

  test("la première photo est la couverture, avec sa pastille", () => {
    const { container } = render(
      <Harness
        values={{
          photos: [
            { id: "a", name: "a.jpg", url: "blob:premiere" },
            { id: "b", name: "b.jpg", url: "blob:seconde" },
          ],
        }}
      />
    )

    const images = container.querySelectorAll("img")
    expect(images).toHaveLength(1)
    expect(images[0]).toHaveAttribute("src", "blob:premiere")
    expect(within(preview()).getByText("Couverture")).toBeInTheDocument()
    expect(
      within(preview()).queryByText("Photo de couverture — étape 4")
    ).not.toBeInTheDocument()
  })
})

describe("PropertyPreview : « Avant publication »", () => {
  test("une ligne par étape, avec le numéro de l'étape qui la remplit tant qu'elle n'est pas faite", () => {
    render(<Harness />)

    const checklist = within(preview()).getByRole("region", {
      name: "Avant publication",
    })
    expect(
      within(checklist)
        .getAllByRole("listitem")
        .map((item) => item.textContent)
    ).toEqual([
      "Nom, catégorie et accroche : à faireÉtape 1",
      "Adresse et localisation (facultatif) : à faireÉtape 2",
      "Prix de commercialisation : à faireÉtape 3",
      "Au moins une photo : à faireÉtape 4",
    ])
    expect(within(preview()).getByText("Étape 1")).toBeInTheDocument()
    expect(within(preview()).getByText("Étape 4")).toBeInTheDocument()
  })

  test("une étape faite perd son numéro et se lit « fait » pour un lecteur d'écran", () => {
    render(<Harness completion={[true, true, false, false]} />)

    expect(within(preview()).queryByText("Étape 1")).not.toBeInTheDocument()
    expect(within(preview()).queryByText("Étape 2")).not.toBeInTheDocument()
    expect(within(preview()).getByText("Étape 3")).toBeInTheDocument()
    expect(within(preview()).getByText("Étape 4")).toBeInTheDocument()
    expect(within(preview()).getAllByText(": fait")).toHaveLength(2)
    expect(within(preview()).getAllByText(": à faire")).toHaveLength(2)
  })

  test("tout fait : plus aucun numéro d'étape", () => {
    render(<Harness completion={[true, true, true, true]} />)

    expect(within(preview()).queryByText(/^Étape \d$/)).not.toBeInTheDocument()
    expect(within(preview()).getAllByText(": fait")).toHaveLength(4)
  })
})
