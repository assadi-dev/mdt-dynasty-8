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

import { ModalProvider } from "@/components/shared/Modals/modal-provider"
import { writeRichText } from "@/components/shared/RichText/tests/write-rich-text"

import { PropertyStepProperty } from "../components/form/steps/property-step-property"
import { EMPTY_PROPERTY } from "../hooks/use-property-form"
import { PROPERTY_STEPS } from "../types/property-step"

// Le `ModalProvider` ferme sa fenêtre quand la route change : il lit le chemin courant.
vi.mock("next/navigation", () => ({ usePathname: () => "/properties/editor" }))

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
  categoryOptions = CATEGORIES,
  isOptionsPending = false,
  isOptionsError = false,
  onRetryOptions = vi.fn(),
}: {
  values?: Partial<CreatePropertyDto>
  categoryOptions?: typeof CATEGORIES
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
    // La description se rédige dans la fenêtre unique de l'app.
    <ModalProvider>
      <PropertyStepProperty
        control={form.control}
        typeOptions={TYPES}
        categoryOptions={categoryOptions}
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
    </ModalProvider>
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

  test("nom, catégorie et accroche sont obligatoires : astérisque et `aria-required` ; le type est facultatif", () => {
    render(<Harness />)

    for (const field of [nameField(), categoryField(), summaryField()]) {
      expect(field).toHaveAttribute("aria-required", "true")
    }
    expect(typeField()).not.toHaveAttribute("aria-required", "true")
    expect(screen.getAllByText("*")).toHaveLength(3)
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
          tagline: "Villa pieds dans l'eau, vue sur la baie",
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

  test("la catégorie est grisée quand sa liste est vide, le type reste actif", () => {
    render(<Harness categoryOptions={[]} />)

    expect(categoryField()).toBeDisabled()
    expect(typeField()).toBeEnabled()
  })

  test("la catégorie est active dès que sa liste a des choix", () => {
    render(<Harness />)

    expect(categoryField()).toBeEnabled()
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

  test("le type est facultatif : une croix l'efface ; la catégorie est obligatoire : pas de croix pour la vider", () => {
    render(
      <Harness values={{ typeId: "type-garage", categoryId: "cat-prestige" }} />
    )

    // Une seule croix : celle du type.
    expect(
      document.querySelectorAll('[data-slot="combobox-clear"]')
    ).toHaveLength(1)
  })

  test("effacer le type remet le champ vide, sans erreur", async () => {
    render(
      <Harness values={{ typeId: "type-garage", categoryId: "cat-prestige" }} />
    )
    expect(typeField()).toHaveValue("Garage")

    fireEvent.click(
      document.querySelector('[data-slot="combobox-clear"]') as HTMLElement
    )

    await waitFor(() => expect(typeField()).toHaveValue(""))
    expect(typeField()).not.toHaveAttribute("aria-invalid", "true")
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
        values={{ tagline: "Villa pieds dans l'eau, vue sur la baie" }}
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
    expect(values().chestType).toBe("chest")
  })

  test("saisir la capacité l'enregistre en nombre", async () => {
    render(<Harness values={{ chestType: "chest" }} />)

    fireEvent.change(
      await screen.findByRole("textbox", { name: "Capacité du coffre" }),
      {
        target: { value: "250" },
      }
    )

    expect(values().chestCapacity).toBe(250)
  })

  test("reprend la capacité d'un bien avec coffre", async () => {
    render(<Harness values={{ chestType: "chest", chestCapacity: 250 }} />)

    expect(
      await screen.findByRole("textbox", { name: "Capacité du coffre" })
    ).toHaveValue("250")
  })

  test.each(["Pas de coffre", "Sur demande"])(
    "choisir « %s » referme la capacité",
    async (title) => {
      render(<Harness values={{ chestType: "chest", chestCapacity: 250 }} />)
      await screen.findByRole("textbox", { name: "Capacité du coffre" })

      click(screen.getByText(title))

      await waitFor(() => expect(capacity()).not.toBeInTheDocument())
    }
  )
})

describe("PropertyStepProperty : la validation de l'étape", () => {
  test("valider à vide affiche les trois erreurs des champs obligatoires (nom, catégorie, accroche), pas celle du type", async () => {
    render(<Harness />)

    validate()

    expect(
      await screen.findByText("Saisissez le nom du bien.")
    ).toBeInTheDocument()
    expect(
      screen.getByText("Choisissez une catégorie de bien.")
    ).toBeInTheDocument()
    expect(
      screen.getByText("Saisissez l'accroche du bien.")
    ).toBeInTheDocument()
    expect(nameField()).toHaveAttribute("aria-invalid", "true")
    expect(categoryField()).toHaveAttribute("aria-invalid", "true")
    // Le type est facultatif : ni message, ni champ en erreur.
    expect(screen.queryByText("Choisissez un type de propriété.")).toBeNull()
    expect(typeField()).not.toHaveAttribute("aria-invalid", "true")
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
    render(<Harness values={{ chestType: "chest" }} />)

    validate()

    expect(
      await screen.findByText("Indiquez la capacité du coffre.")
    ).toBeInTheDocument()
    expect(
      await screen.findByRole("textbox", { name: "Capacité du coffre" })
    ).toHaveAttribute("aria-invalid", "true")
  })

  test("l'étape est valide une fois nom, catégorie et accroche remplis, sans type (le coffre « aucun » n'exige rien)", async () => {
    render(
      <Harness
        values={{
          name: "Loft",
          typeId: "",
          categoryId: "cat-residential",
          tagline: "Grand loft lumineux",
        }}
      />
    )

    validate()

    await waitFor(() =>
      expect(screen.queryByText(/Saisissez|Choisissez/)).not.toBeInTheDocument()
    )
  })
})

describe("PropertyStepProperty : la description, rédigée dans une fenêtre", () => {
  // Le compteur seul (« 15 caractères », « 2 171 caractères ») : l'aide de l'accroche dit aussi « 50 caractères maximum ».
  const COUNT = /^[\d\s]+ caractères?$/

  const writeButton = () => screen.getByRole("button", { name: "Rédiger" })
  const dialog = () => screen.findByRole("dialog")
  // L'éditeur de texte riche se monte juste après la fenêtre : on attend sa zone de saisie.
  const editorField = () =>
    screen.findByRole("textbox", { name: "Texte de présentation du bien" })

  test("fermée : le titre, l'explication et « Rédiger », sans fenêtre", () => {
    render(<Harness />)

    expect(screen.getByText("Texte de présentation")).toBeInTheDocument()
    expect(
      screen.getByText(
        "Affiché sur la fiche publique du catalogue. Rédaction en ligne, sans quitter l'étape."
      )
    ).toBeInTheDocument()
    expect(writeButton()).toHaveAttribute("aria-haspopup", "dialog")
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  test("« Rédiger » ouvre une fenêtre avec un éditeur vide", async () => {
    render(<Harness />)

    fireEvent.click(writeButton())

    const modal = await dialog()
    // La fenêtre est élargie (42 rem au lieu des 32 de `lg`).
    expect(modal).toHaveClass("sm:max-w-2xl")
    expect(modal).not.toHaveClass("sm:max-w-lg")
    expect(
      within(modal).getByRole("heading", { name: "Texte de présentation" })
    ).toBeInTheDocument()
    expect((await editorField()).textContent).toBe("")
  })

  test("la fenêtre porte le texte existant", async () => {
    render(<Harness values={{ description: "Texte existant." }} />)

    fireEvent.click(screen.getByRole("button", { name: "Modifier" }))

    await dialog()
    await waitFor(async () =>
      expect(await editorField()).toHaveTextContent("Texte existant.")
    )
  })

  test("« Valider » met le Markdown dans le formulaire, ferme la fenêtre et le bouton dit « Modifier »", async () => {
    render(<Harness />)
    fireEvent.click(writeButton())
    const modal = await dialog()

    await writeRichText(await editorField(), "Villa **contemporaine**.")
    // Rien n'est enregistré tant qu'on n'a pas validé : le texte n'est qu'un brouillon.
    expect(values().description).toBe("")
    click(within(modal).getByRole("button", { name: "Valider" }))

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
    expect(values().description).toBe("Villa **contemporaine**.")
    expect(screen.getByRole("button", { name: "Modifier" })).toBeInTheDocument()
    // Sous la ligne : le nombre de caractères lus (sans la syntaxe `**`), pas le texte.
    expect(screen.getByText("20 caractères")).toBeInTheDocument()
    expect(screen.queryByText("Villa contemporaine.")).not.toBeInTheDocument()
  })

  test("« Annuler » abandonne le brouillon : le formulaire n'est pas touché", async () => {
    render(<Harness values={{ description: "Texte existant." }} />)
    fireEvent.click(screen.getByRole("button", { name: "Modifier" }))
    const modal = await dialog()

    await writeRichText(await editorField(), "Autre texte.")
    click(within(modal).getByRole("button", { name: "Annuler" }))

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
    expect(values().description).toBe("Texte existant.")
  })

  test("rouvrir la fenêtre repart du texte du formulaire, pas d'un brouillon abandonné", async () => {
    render(<Harness />)
    fireEvent.click(writeButton())
    const modal = await dialog()
    await writeRichText(await editorField(), "Brouillon perdu.")
    click(within(modal).getByRole("button", { name: "Annuler" }))
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )

    fireEvent.click(writeButton())

    await dialog()
    expect((await editorField()).textContent).toBe("")
  })

  test("vider le texte et valider retire la description : « Rédiger » revient", async () => {
    render(<Harness values={{ description: "Texte existant." }} />)
    fireEvent.click(screen.getByRole("button", { name: "Modifier" }))
    const modal = await dialog()

    await writeRichText(await editorField(), "")
    click(within(modal).getByRole("button", { name: "Valider" }))

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
    expect(values().description).toBe("")
    expect(screen.getByRole("button", { name: "Rédiger" })).toBeInTheDocument()
    expect(screen.queryByText(COUNT)).not.toBeInTheDocument()
  })

  test("un bien qui a déjà une description propose « Modifier » et en montre le nombre de caractères, pas le texte", () => {
    render(<Harness values={{ description: "Texte existant." }} />)

    expect(screen.getByRole("button", { name: "Modifier" })).toBeInTheDocument()
    expect(screen.getByText("15 caractères")).toBeInTheDocument()
    expect(screen.queryByText("Texte existant.")).not.toBeInTheDocument()
  })

  test("sans description : pas de compteur", () => {
    render(<Harness />)

    expect(screen.queryByText(COUNT)).not.toBeInTheDocument()
  })

  test("un seul caractère : « 1 caractère », sans s", () => {
    render(<Harness values={{ description: "a" }} />)

    expect(screen.getByText("1 caractère")).toBeInTheDocument()
  })

  test("les milliers sont séparés : « 2 171 caractères »", () => {
    render(<Harness values={{ description: "a".repeat(2171) }} />)

    expect(screen.getByText("2 171 caractères")).toBeInTheDocument()
  })

  test("le compteur ne compte que le texte lu : sans la syntaxe Markdown ni les sauts entre blocs", () => {
    render(
      <Harness
        values={{
          description:
            "## Salon\n\nUn **grand** séjour avec [vue](https://example.com).",
        }}
      />
    )

    // « Salon » (5) + « Un grand séjour avec vue. » (25).
    expect(screen.getByText("30 caractères")).toBeInTheDocument()
  })
})
