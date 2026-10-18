import { zodResolver } from "@hookform/resolvers/zod"
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { useForm, useWatch, type FieldPath } from "react-hook-form"
import { describe, expect, test, vi } from "vitest"

import {
  createPropertySchema,
  type CreateProperty,
  type CreatePropertyDto,
} from "@/features/properties/dto/schema"

import { PropertyStepProperty } from "../components/form/steps/property-step-property"
import { EMPTY_PROPERTY } from "../hooks/use-property-form"
import { PROPERTY_STEPS } from "../types/property-step"

const TYPES = [
  { value: "type-apartment", label: "Appartement" },
  { value: "type-garage", label: "Garage" },
]

const CATEGORIES = [
  { value: "cat-residential", label: "Résidentiel" },
  { value: "cat-commercial", label: "Commercial" },
  { value: "cat-prestige", label: "Prestige" },
]

// Les listes, les cartes et les interrupteurs de Base UI réagissent aux événements de pointeur complets.
function click(element: HTMLElement) {
  fireEvent.pointerDown(element)
  fireEvent.mouseDown(element)
  fireEvent.pointerUp(element)
  fireEvent.mouseUp(element)
  fireEvent.click(element)
}

// Ouvre une liste, choisit une option, puis attend qu'elle soit refermée : une liste rouverte
// avant sa fermeture complète ignore le clic.
async function choose(field: HTMLElement, option: string) {
  click(field)
  click(await screen.findByRole("option", { name: option }))
  await waitFor(() =>
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument()
  )
}

// L'étape seule, dans le formulaire des quatre étapes : un bouton valide ses champs comme le fait
// « Continuer », un autre affiche les valeurs du formulaire.
function Harness({
  values = {},
  isOptionsPending = false,
  isOptionsError = false,
  onRetryOptions = vi.fn(),
}: {
  values?: Partial<CreatePropertyDto>
  isOptionsPending?: boolean
  isOptionsError?: boolean
  onRetryOptions?: () => void
}) {
  const form = useForm<CreatePropertyDto, unknown, CreateProperty>({
    resolver: zodResolver(createPropertySchema),
    mode: "onChange",
    defaultValues: { ...EMPTY_PROPERTY, ...values },
  })
  const watched = useWatch({ control: form.control })
  return (
    <>
      <PropertyStepProperty
        control={form.control}
        typeOptions={TYPES}
        categoryOptions={CATEGORIES}
        isOptionsPending={isOptionsPending}
        isOptionsError={isOptionsError}
        onRetryOptions={onRetryOptions}
      />
      <button
        type="button"
        onClick={() =>
          void form.trigger([
            ...PROPERTY_STEPS[0].fields,
          ] as FieldPath<CreatePropertyDto>[])
        }
      >
        Valider l&apos;étape
      </button>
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
const nameField = () => screen.getByRole("textbox", { name: "Nom du bien" })
// Le type et la catégorie sont des combobox : un champ de saisie qui filtre une liste.
const typeField = () =>
  screen.getByRole("combobox", { name: "Type de propriété" })
const categoryField = () => screen.getByRole("combobox", { name: "Catégorie" })
const summaryField = () => screen.getByRole("textbox", { name: "Accroche" })
const storage = () =>
  screen.getByRole("radiogroup", { name: "Coffre de stockage" })
const capacity = () =>
  screen.queryByRole("textbox", { name: "Capacité du coffre" })

describe("PropertyStepProperty : les champs", () => {
  test("les trois sections de la maquette, dans l'ordre", () => {
    render(<Harness />)

    expect(
      screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)
    ).toEqual(["Identité", "Caractéristiques", "Description"])
  })

  test("nom, type et accroche sont obligatoires : astérisque et `aria-required`", () => {
    render(<Harness />)

    for (const field of [nameField(), typeField(), summaryField()]) {
      expect(field).toHaveAttribute("aria-required", "true")
    }
    expect(screen.getAllByText("*")).toHaveLength(3)
  })

  test("la catégorie est facultative : ni astérisque ni `aria-required`", () => {
    render(<Harness />)

    expect(categoryField()).not.toHaveAttribute("aria-required")
  })

  test("les champs partent vides pour un nouveau bien", () => {
    render(<Harness />)

    expect(nameField()).toHaveValue("")
    expect(typeField()).toHaveValue("")
    expect(typeField()).toHaveAttribute("placeholder", "Choisir un type")
    expect(categoryField()).toHaveValue("")
    expect(categoryField()).toHaveAttribute(
      "placeholder",
      "Choisir une catégorie"
    )
    expect(summaryField()).toHaveValue("")
    expect(
      screen.getByRole("switch", { name: "Bien meublé" })
    ).not.toBeChecked()
  })

  test("reprend les valeurs d'un bien existant", () => {
    render(
      <Harness
        values={{
          name: "Villa Vespucci Beach",
          typeId: "type-garage",
          categoryId: "cat-prestige",
          summary: "Villa pieds dans l'eau, vue sur la baie",
          isFurnished: true,
        }}
      />
    )

    expect(nameField()).toHaveValue("Villa Vespucci Beach")
    expect(typeField()).toHaveValue("Garage")
    expect(categoryField()).toHaveValue("Prestige")
    expect(summaryField()).toHaveValue(
      "Villa pieds dans l'eau, vue sur la baie"
    )
    expect(screen.getByRole("switch", { name: "Bien meublé" })).toBeChecked()
  })

  test("saisir le nom l'enregistre dans le formulaire", () => {
    render(<Harness />)

    fireEvent.change(nameField(), { target: { value: "Loft Vinewood" } })

    expect(values().name).toBe("Loft Vinewood")
  })

  test("choisir un type enregistre son identifiant et l'affiche dans le champ", async () => {
    render(<Harness />)

    await choose(typeField(), "Appartement")

    expect(values().typeId).toBe("type-apartment")
    expect(typeField()).toHaveValue("Appartement")
  })

  test("pendant le chargement des listes, le type et la catégorie sont désactivés", () => {
    render(<Harness isOptionsPending />)

    expect(typeField()).toBeDisabled()
    expect(categoryField()).toBeDisabled()
  })

  test("si les listes ne se chargent pas, une alerte propose de réessayer", () => {
    const onRetryOptions = vi.fn()
    render(<Harness isOptionsError onRetryOptions={onRetryOptions} />)

    const alert = screen.getByRole("alert")
    expect(alert).toHaveTextContent(
      "Impossible de charger les types et catégories de biens."
    )
    click(within(alert).getByRole("button", { name: "Réessayer" }))

    expect(onRetryOptions).toHaveBeenCalledTimes(1)
  })
})

describe("PropertyStepProperty : les combobox (type de propriété, catégorie)", () => {
  test("la liste du type propose tous les types", async () => {
    render(<Harness />)

    click(typeField())

    await screen.findByRole("option", { name: "Garage" })
    expect(
      screen.getAllByRole("option").map((option) => option.textContent)
    ).toEqual(["Appartement", "Garage"])
  })

  test("taper dans le type filtre la liste", async () => {
    render(<Harness />)

    click(typeField())
    fireEvent.change(typeField(), { target: { value: "gar" } })

    await waitFor(() =>
      expect(
        screen.getAllByRole("option").map((option) => option.textContent)
      ).toEqual(["Garage"])
    )
  })

  test("une recherche sans résultat affiche « Aucun résultat »", async () => {
    render(<Harness />)

    click(typeField())
    fireEvent.change(typeField(), { target: { value: "zzz" } })

    expect(await screen.findByText("Aucun résultat")).toBeInTheDocument()
  })

  test("choisir une catégorie enregistre son identifiant", async () => {
    render(<Harness />)

    await choose(categoryField(), "Commercial")

    expect(values().categoryId).toBe("cat-commercial")
    expect(categoryField()).toHaveValue("Commercial")
  })

  test("la catégorie s'efface par la croix : la valeur revient à vide", async () => {
    render(<Harness values={{ categoryId: "cat-prestige" }} />)
    expect(categoryField()).toHaveValue("Prestige")

    click(document.querySelector('[data-slot="combobox-clear"]') as HTMLElement)

    await waitFor(() => expect(categoryField()).toHaveValue(""))
    expect(values().categoryId).toBe("")
  })

  test("le type n'a pas de croix : il est obligatoire", () => {
    render(<Harness values={{ typeId: "type-garage" }} />)

    // Une seule croix sur la page : celle de la catégorie (absente tant qu'elle est vide).
    expect(
      document.querySelectorAll('[data-slot="combobox-clear"]')
    ).toHaveLength(0)
  })

  test("la catégorie reste facultative à la validation", async () => {
    render(
      <Harness
        values={{
          name: "Loft",
          typeId: "type-apartment",
          summary: "Grand loft lumineux",
        }}
      />
    )

    validate()

    await waitFor(() =>
      expect(screen.queryByText(/Saisissez|Choisissez/)).not.toBeInTheDocument()
    )
  })
})

describe("PropertyStepProperty : l'accroche", () => {
  test("le compteur suit la saisie, sur 50 caractères", () => {
    render(<Harness />)
    expect(screen.getByText("0 / 50")).toBeInTheDocument()

    fireEvent.change(summaryField(), { target: { value: "Vue sur la baie" } })

    expect(screen.getByText("15 / 50")).toBeInTheDocument()
  })

  test("l'aide rappelle la règle et le champ ne laisse pas dépasser 50 caractères", () => {
    render(<Harness />)

    expect(
      screen.getByText(
        "Phrase courte qui résume le bien · 50 caractères maximum"
      )
    ).toBeInTheDocument()
    expect(summaryField()).toHaveAttribute("maxlength", "50")
  })

  test("le compteur reprend le texte d'un bien existant", () => {
    render(
      <Harness
        values={{ summary: "Villa pieds dans l'eau, vue sur la baie" }}
      />
    )

    expect(screen.getByText("39 / 50")).toBeInTheDocument()
  })
})

describe("PropertyStepProperty : le coffre de stockage", () => {
  test("trois cartes, « Pas de coffre » choisie, et pas de capacité à saisir", () => {
    render(<Harness />)

    expect(within(storage()).getAllByRole("radio")).toHaveLength(3)
    expect(
      within(storage()).getByRole("radio", { name: /Pas de coffre/ })
    ).toBeChecked()
    expect(screen.getByText("Aucun stockage")).toBeInTheDocument()
    expect(screen.getByText("Selon la négociation")).toBeInTheDocument()
    expect(screen.getByText("Capacité définie")).toBeInTheDocument()
    expect(capacity()).not.toBeInTheDocument()
  })

  test("« Avec coffre » fait apparaître la capacité, en kg", async () => {
    render(<Harness />)

    click(screen.getByText("Avec coffre"))

    // La bande se déplie par une animation : on attend qu'elle soit visible.
    const field = await screen.findByRole("textbox", {
      name: "Capacité du coffre",
    })
    await waitFor(() => expect(field).toBeVisible())
    expect(screen.getByText("kg")).toBeInTheDocument()
    expect(values().storageType).toBe("chest")
  })

  test("saisir la capacité l'enregistre en nombre", async () => {
    render(<Harness values={{ storageType: "chest" }} />)

    fireEvent.change(
      await screen.findByRole("textbox", { name: "Capacité du coffre" }),
      {
        target: { value: "250" },
      }
    )

    expect(values().storageCapacity).toBe(250)
  })

  test("reprend la capacité d'un bien avec coffre", async () => {
    render(<Harness values={{ storageType: "chest", storageCapacity: 250 }} />)

    expect(
      await screen.findByRole("textbox", { name: "Capacité du coffre" })
    ).toHaveValue("250")
  })

  test.each(["Pas de coffre", "Sur demande"])(
    "choisir « %s » referme la capacité",
    async (title) => {
      render(
        <Harness values={{ storageType: "chest", storageCapacity: 250 }} />
      )
      await screen.findByRole("textbox", { name: "Capacité du coffre" })

      click(screen.getByText(title))

      await waitFor(() => expect(capacity()).not.toBeInTheDocument())
    }
  )
})

describe("PropertyStepProperty : la validation de l'étape", () => {
  test("valider à vide affiche les trois erreurs sous les champs obligatoires", async () => {
    render(<Harness />)

    validate()

    expect(
      await screen.findByText("Saisissez le nom du bien.")
    ).toBeInTheDocument()
    expect(
      screen.getByText("Choisissez un type de propriété.")
    ).toBeInTheDocument()
    expect(
      screen.getByText("Saisissez l'accroche du bien.")
    ).toBeInTheDocument()
    expect(nameField()).toHaveAttribute("aria-invalid", "true")
    expect(typeField()).toHaveAttribute("aria-invalid", "true")
  })

  test("l'erreur disparaît quand le champ est corrigé", async () => {
    render(<Harness />)
    validate()
    await screen.findByText("Saisissez le nom du bien.")

    fireEvent.change(nameField(), { target: { value: "Loft" } })

    await waitFor(() =>
      expect(
        screen.queryByText("Saisissez le nom du bien.")
      ).not.toBeInTheDocument()
    )
  })

  test("« Avec coffre » sans capacité : l'erreur s'affiche sous la bande de capacité", async () => {
    render(<Harness values={{ storageType: "chest" }} />)

    validate()

    expect(
      await screen.findByText("Indiquez la capacité du coffre.")
    ).toBeInTheDocument()
    expect(
      await screen.findByRole("textbox", { name: "Capacité du coffre" })
    ).toHaveAttribute("aria-invalid", "true")
  })

  test("l'étape est valide une fois nom, type et accroche remplis (le coffre « aucun » n'exige rien)", async () => {
    render(
      <Harness
        values={{
          name: "Loft",
          typeId: "type-apartment",
          summary: "Grand loft lumineux",
        }}
      />
    )

    validate()

    await waitFor(() =>
      expect(screen.queryByText(/Saisissez|Choisissez/)).not.toBeInTheDocument()
    )
  })
})

describe("PropertyStepProperty : la description, rédigée en ligne", () => {
  const writeButton = () => screen.getByRole("button", { name: "Rédiger" })

  test("fermée : le titre, l'explication et « Rédiger », sans zone de texte", () => {
    render(<Harness />)

    expect(screen.getByText("Texte de présentation")).toBeInTheDocument()
    expect(
      screen.getByText(
        "Affiché sur la fiche publique du catalogue. Rédaction en ligne, sans quitter l'étape."
      )
    ).toBeInTheDocument()
    expect(writeButton()).toHaveAttribute("aria-expanded", "false")
    expect(
      screen.queryByRole("textbox", { name: "Texte de présentation" })
    ).not.toBeInTheDocument()
  })

  test("« Rédiger » déplie la zone de texte et devient « Terminer »", async () => {
    render(<Harness />)

    fireEvent.click(writeButton())

    // La zone se déplie par une animation : on attend qu'elle soit visible.
    const textarea = await screen.findByRole("textbox", {
      name: "Texte de présentation",
    })
    await waitFor(() => expect(textarea).toBeVisible())
    const done = screen.getByRole("button", { name: "Terminer" })
    expect(done).toHaveAttribute("aria-expanded", "true")
    expect(
      screen.queryByRole("button", { name: "Rédiger" })
    ).not.toBeInTheDocument()
  })

  test("le texte saisi est enregistré, la zone limitée à 2000 caractères", async () => {
    render(<Harness />)
    fireEvent.click(writeButton())

    const textarea = await screen.findByRole("textbox", {
      name: "Texte de présentation",
    })
    fireEvent.change(textarea, { target: { value: "Villa contemporaine." } })

    expect(values().description).toBe("Villa contemporaine.")
    expect(textarea).toHaveAttribute("maxlength", "2000")
  })

  test("« Terminer » referme : le bouton dit « Modifier » et le texte s'aperçoit", async () => {
    render(<Harness />)
    fireEvent.click(writeButton())
    fireEvent.change(
      await screen.findByRole("textbox", { name: "Texte de présentation" }),
      { target: { value: "Villa contemporaine." } }
    )

    fireEvent.click(screen.getByRole("button", { name: "Terminer" }))

    await waitFor(() =>
      expect(
        screen.queryByRole("textbox", { name: "Texte de présentation" })
      ).not.toBeInTheDocument()
    )
    expect(screen.getByRole("button", { name: "Modifier" })).toBeInTheDocument()
    expect(await screen.findByText("Villa contemporaine.")).toBeInTheDocument()
  })

  test("sans texte, refermer redonne « Rédiger » et n'aperçoit rien", async () => {
    render(<Harness />)
    fireEvent.click(writeButton())
    await screen.findByRole("textbox", { name: "Texte de présentation" })

    fireEvent.click(screen.getByRole("button", { name: "Terminer" }))

    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Rédiger" })
      ).toBeInTheDocument()
    )
  })

  test("un bien qui a déjà une description propose « Modifier » dès l'ouverture", () => {
    render(<Harness values={{ description: "Texte existant." }} />)

    expect(screen.getByRole("button", { name: "Modifier" })).toBeInTheDocument()
    expect(screen.getByText("Texte existant.")).toBeInTheDocument()
  })
})
