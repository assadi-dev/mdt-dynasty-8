import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { ModalProvider } from "@/components/shared/Modals/modal-provider"
import type { Property } from "@/features/properties/dto/schema"
import { toast } from "@/lib/toaster"

import { PropertyForm } from "../components/form/property-form"
import { PropertiesMock } from "../mocks/properties.mock"

// Le `ModalProvider` ferme sa fenêtre quand la route change : il lit le chemin courant.
vi.mock("next/navigation", () => ({ usePathname: () => "/properties/editor" }))
vi.mock("@/lib/toaster", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}))
// L'adresse proposée d'après la position, sans charger les rues depuis GitHub.
vi.mock("@/components/shared/Map/gta-places", () => ({
  findGtaAddress: vi.fn(async () => "Prosperity St, Del Perro"),
}))

// La carte (Leaflet, et les noms de rues chargés en ligne) n'est pas le sujet ici : un simple cadre
// qui donne ses repères.
vi.mock("@/components/shared/Map/gta-map", () => ({
  GtaMap: ({
    positions,
    label,
  }: {
    positions: readonly (readonly [number, number])[]
    label?: string
  }) => (
    <div role="img" aria-label={label}>
      {JSON.stringify(positions)}
    </div>
  ),
}))

const VILLA = "mock-property-001"

function setup(property?: Property) {
  const onSuccess = vi.fn()
  const onStepChange = vi.fn()
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
  const view = render(
    <QueryClientProvider client={queryClient}>
      {/* La description se rédige dans la fenêtre unique de l'app. */}
      <ModalProvider>
        <PropertyForm
          property={property}
          onSuccess={onSuccess}
          onStepChange={onStepChange}
        />
      </ModalProvider>
    </QueryClientProvider>
  )
  return { onSuccess, onStepChange, ...view }
}

const button = (name: string) => screen.getByRole("button", { name })

// Le libellé du bouton d'action change par un fondu en deux temps (l'ancien sort, le nouveau entre) :
// à la dernière étape on attend « Enregistrer » au lieu de le lire au même instant que le stepper.
// L'enregistrement final : le bouton de la barre d'action, le seul `type="submit"`. En modification, « Enregistrer » du haut de la
// page (`SaveButton`, `type="button"`) porte le même nom.
const savingButton = () =>
  waitFor(() => {
    const found = screen
      .getAllByRole("button", { name: "Enregistrer" })
      .find((candidate) => candidate.getAttribute("type") === "submit")
    if (!found) throw new Error("« Enregistrer » de la barre d'action absent.")
    return found
  })
// Le nom de la carte de l'étape courante : « Étape 2 sur 4 — Adresse et localisation ».
const card = (name: string) => screen.getByRole("region", { name })
const stepper = () =>
  screen.getByRole("navigation", { name: "Étapes de l'éditeur de bien" })
const currentStep = () =>
  within(stepper())
    .getByRole("button", { current: "step" })
    .textContent?.replace(/^\d/, "")
const checklist = () =>
  screen.getByRole("region", { name: "Avant publication" })

async function next() {
  fireEvent.click(button("Continuer"))
}

// Les listes et les cartes de Base UI réagissent aux événements de pointeur complets.
function click(element: HTMLElement) {
  fireEvent.pointerDown(element)
  fireEvent.mouseDown(element)
  fireEvent.pointerUp(element)
  fireEvent.mouseUp(element)
  fireEvent.click(element)
}

// Choisit une option dans un combobox (type, catégorie) et attend que la liste soit refermée.
async function chooseOption(field: string, option: string) {
  const input = screen.getByRole("combobox", { name: field })
  await waitFor(() => expect(input).toBeEnabled())
  click(input)
  click(await screen.findByRole("option", { name: option }))
  await waitFor(() =>
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument()
  )
}

// Remplit l'étape 1 : nom, catégorie et accroche sont obligatoires, le type est facultatif (`type: false` le laisse vide).
async function fillStepOne({ category = true, type = true } = {}) {
  fireEvent.change(screen.getByRole("textbox", { name: "Nom du bien" }), {
    target: { value: "Studio Del Perro" },
  })
  if (type) await chooseOption("Type de propriété", "Garage")
  if (category) await chooseOption("Catégorie", "Commercial")
  fireEvent.change(screen.getByRole("textbox", { name: "Accroche" }), {
    target: { value: "Studio avec vue sur la plage" },
  })
}

beforeEach(() => {
  PropertiesMock.reset()
  vi.clearAllMocks()
})

describe("création : à l'étape 1", () => {
  test("le stepper est à la première étape, « Précédent » est désactivé", () => {
    setup()

    expect(currentStep()).toBe("Le bien")
    expect(button("Précédent")).toBeDisabled()
    expect(button("Continuer")).toBeEnabled()
    expect(card("Étape 1 sur 4 — Le bien")).toBeInTheDocument()
  })

  test("« Avant publication » : seule l'étape facultative (adresse et localisation) est faite à l'ouverture, les autres montrent leur étape", () => {
    setup()

    expect(
      within(checklist())
        .getAllByText(/^Étape \d$/)
        .map((tag) => tag.textContent)
    ).toEqual(["Étape 1", "Étape 3", "Étape 4"])
    expect(
      within(checklist()).getByText(/Adresse et localisation \(facultatif\)/)
    ).toHaveTextContent(": fait")
  })

  test("l'aperçu attend le nom du bien et ne montre que « Disponible »", () => {
    setup()

    const preview = screen.getByRole("complementary", {
      name: "Aperçu de la fiche",
    })
    expect(within(preview).getByText("Nom du bien")).toBeInTheDocument()
    expect(within(preview).getByText("Disponible")).toBeInTheDocument()
    expect(within(preview).queryByText("Meublé")).not.toBeInTheDocument()
  })

  test("sous `md`, l'aperçu est masqué : le formulaire prend l'écran", () => {
    setup()

    expect(
      screen.getByRole("complementary", { name: "Aperçu de la fiche" })
    ).toHaveClass("hidden", "md:flex")
  })

  test("« Continuer » refusé : on reste à l'étape 1 et le rappel passe en corail", async () => {
    const { onStepChange } = setup()

    await next()

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveClass("text-lux-alert-soft")
    )
    expect(currentStep()).toBe("Le bien")
    expect(onStepChange).not.toHaveBeenCalled()
  })

  test("Entrée dans le formulaire se comporte comme « Continuer » : refusée ici", async () => {
    const { container } = setup()

    fireEvent.submit(container.querySelector("form") as HTMLFormElement)

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveClass("text-lux-alert-soft")
    )
    expect(currentStep()).toBe("Le bien")
    expect(toast.success).not.toHaveBeenCalled()
  })

  test("la pastille d'une étape pas encore atteinte ne mène nulle part", () => {
    setup()

    fireEvent.click(within(stepper()).getByRole("button", { name: /Photos/ }))

    expect(currentStep()).toBe("Le bien")
  })
})

describe("création : l'étape 1 « Le bien »", () => {
  test("elle montre ses champs : nom, type, accroche, meublé, coffre, description", () => {
    setup()

    const step = card("Étape 1 sur 4 — Le bien")
    expect(
      within(step).getByRole("textbox", { name: "Nom du bien" })
    ).toBeInTheDocument()
    expect(
      within(step).getByRole("combobox", { name: "Type de propriété" })
    ).toBeInTheDocument()
    expect(
      within(step).getByRole("combobox", { name: "Catégorie" })
    ).toBeInTheDocument()
    expect(
      within(step).getByRole("textbox", { name: "Accroche" })
    ).toBeInTheDocument()
    expect(
      within(step).getByRole("switch", { name: "Bien meublé" })
    ).toBeInTheDocument()
    expect(
      within(step).getByRole("radiogroup", { name: "Coffre de stockage" })
    ).toBeInTheDocument()
    expect(
      within(step).getByRole("button", { name: "Rédiger" })
    ).toBeInTheDocument()
  })

  test("« Continuer » à vide affiche les erreurs sous les champs obligatoires et reste à l'étape 1", async () => {
    setup()

    await next()

    expect(
      await screen.findByText("Saisissez le nom du bien.")
    ).toBeInTheDocument()
    expect(
      screen.getByText("Choisissez une catégorie de bien.")
    ).toBeInTheDocument()
    // Le type est facultatif : aucune erreur sous lui.
    expect(screen.queryByText("Choisissez un type de propriété.")).toBeNull()
    expect(
      screen.getByText("Saisissez l'accroche du bien.")
    ).toBeInTheDocument()
    expect(currentStep()).toBe("Le bien")
    expect(screen.getByRole("status")).toHaveClass("text-lux-alert-soft")
  })

  test("corriger un champ fait disparaître son erreur sans attendre de le quitter", async () => {
    setup()
    await next()
    await screen.findByText("Saisissez le nom du bien.")

    fireEvent.change(screen.getByRole("textbox", { name: "Nom du bien" }), {
      target: { value: "Studio" },
    })

    await waitFor(() =>
      expect(
        screen.queryByText("Saisissez le nom du bien.")
      ).not.toBeInTheDocument()
    )
    // Les autres erreurs restent.
    expect(
      screen.getByText("Saisissez l'accroche du bien.")
    ).toBeInTheDocument()
  })

  test("l'aperçu suit la saisie : le nom, puis le type", async () => {
    setup()
    const preview = screen.getByRole("complementary", {
      name: "Aperçu de la fiche",
    })

    await fillStepOne()

    expect(within(preview).getByText("Studio Del Perro")).toBeInTheDocument()
    expect(within(preview).getByText("Garage")).toBeInTheDocument()
    expect(within(preview).queryByText("Nom du bien")).not.toBeInTheDocument()
  })

  test("l'aperçu montre la pastille « Meublé » quand on coche l'interrupteur", async () => {
    setup()
    const preview = screen.getByRole("complementary", {
      name: "Aperçu de la fiche",
    })

    click(screen.getByRole("switch", { name: "Bien meublé" }))

    expect(await within(preview).findByText("Meublé")).toBeInTheDocument()
  })

  test("avec les champs obligatoires remplis, « Continuer » passe à l'étape 2 et coche la première ligne", async () => {
    const { onStepChange } = setup()
    await fillStepOne()

    await next()

    await waitFor(() => expect(currentStep()).toBe("Adresse et localisation"))
    expect(onStepChange).toHaveBeenCalledWith(1)
    // « Nom, catégorie et accroche » est faite : plus de « Étape 1 » dans la liste (l'étape 2, facultative, l'était déjà).
    await waitFor(() =>
      expect(within(checklist()).queryByText("Étape 1")).not.toBeInTheDocument()
    )
    expect(
      within(checklist())
        .getAllByText(/^Étape \d$/)
        .map((tag) => tag.textContent)
    ).toEqual(["Étape 3", "Étape 4"])
    // Revenir en arrière garde la saisie.
    fireEvent.click(button("Précédent"))
    await waitFor(() => expect(currentStep()).toBe("Le bien"))
    expect(screen.getByRole("textbox", { name: "Nom du bien" })).toHaveValue(
      "Studio Del Perro"
    )
  })

  test("le type et la catégorie choisis se gardent en revenant en arrière", async () => {
    setup()
    await fillStepOne()

    await next()
    await waitFor(() => expect(currentStep()).toBe("Adresse et localisation"))
    fireEvent.click(button("Précédent"))
    await waitFor(() => expect(currentStep()).toBe("Le bien"))

    expect(
      screen.getByRole("combobox", { name: "Type de propriété" })
    ).toHaveValue("Garage")
    expect(screen.getByRole("combobox", { name: "Catégorie" })).toHaveValue(
      "Commercial"
    )
  })

  test("sans catégorie, « Continuer » reste à l'étape 1 et signale la catégorie : elle est obligatoire", async () => {
    setup()
    await fillStepOne({ category: false })

    await next()

    expect(
      await screen.findByText("Choisissez une catégorie de bien.")
    ).toBeInTheDocument()
    expect(currentStep()).toBe("Le bien")
  })

  test("sans type, « Continuer » passe à l'étape 2 : le type est facultatif", async () => {
    setup()
    await fillStepOne({ type: false })

    await next()

    await waitFor(() => expect(currentStep()).toBe("Adresse et localisation"))
    expect(screen.queryByText("Choisissez un type de propriété.")).toBeNull()
  })

  test("« Avec coffre » sans capacité bloque l'étape et signale la capacité", async () => {
    setup()
    await fillStepOne()
    click(screen.getByText("Avec coffre"))
    await screen.findByRole("textbox", { name: "Capacité du coffre" })

    await next()

    expect(
      await screen.findByText("Indiquez la capacité du coffre.")
    ).toBeInTheDocument()
    expect(currentStep()).toBe("Le bien")
  })

  test("« Avec coffre » et une capacité : l'étape passe", async () => {
    setup()
    await fillStepOne()
    click(screen.getByText("Avec coffre"))
    fireEvent.change(
      await screen.findByRole("textbox", { name: "Capacité du coffre" }),
      {
        target: { value: "250" },
      }
    )

    await next()

    await waitFor(() => expect(currentStep()).toBe("Adresse et localisation"))
  })
})

describe("création : l'étape 3 « Commercialisation »", () => {
  async function reachStepThree() {
    const view = setup()
    await fillStepOne()
    await next()
    await waitFor(() => expect(currentStep()).toBe("Adresse et localisation"))
    fireEvent.change(screen.getByRole("textbox", { name: "Adresse" }), {
      target: { value: "4 Vespucci Boulevard, Del Perro" },
    })
    await next()
    await waitFor(() => expect(currentStep()).toBe("Commercialisation"))
    return view
  }

  test("elle montre le mode (« Location et vente » par défaut), les deux prix et les deux interrupteurs", async () => {
    await reachStepThree()

    const step = card("Étape 3 sur 4 — Commercialisation")
    expect(
      within(step).getByRole("radiogroup", {
        name: "Mode de commercialisation",
      })
    ).toBeInTheDocument()
    expect(
      within(step).getByRole("radio", { checked: true }).closest("label")
    ).toHaveTextContent("Location et vente")
    expect(
      within(step).getByRole("textbox", { name: "Prix de location" })
    ).toBeEnabled()
    expect(
      within(step).getByRole("textbox", { name: "Prix de vente" })
    ).toBeEnabled()
    expect(
      within(step).getByRole("switch", { name: "Mise en ligne" })
    ).toBeChecked()
    expect(
      within(step).getByRole("switch", { name: "Bien disponible" })
    ).toBeChecked()
  })

  test("« Vente » grise le prix de location : « Continuer » ne demande que le prix de vente", async () => {
    await reachStepThree()
    click(screen.getByText("Vente"))
    await waitFor(() =>
      expect(
        screen.getByRole("textbox", { name: "Prix de location" })
      ).toBeDisabled()
    )

    await next()
    expect(
      await screen.findByText("Saisissez le prix de vente.")
    ).toBeInTheDocument()
    expect(
      screen.queryByText("Saisissez le prix de location.")
    ).not.toBeInTheDocument()
    expect(currentStep()).toBe("Commercialisation")

    fireEvent.change(screen.getByRole("textbox", { name: "Prix de vente" }), {
      target: { value: "450000" },
    })
    await next()

    await waitFor(() => expect(currentStep()).toBe("Photos"))
  })

  test("« Continuer » sans prix signale les deux champs et reste à l'étape 3", async () => {
    await reachStepThree()

    await next()

    expect(
      await screen.findByText("Saisissez le prix de location.")
    ).toBeInTheDocument()
    expect(screen.getByText("Saisissez le prix de vente.")).toBeInTheDocument()
    expect(currentStep()).toBe("Commercialisation")
  })

  test("avec les deux prix, « Continuer » passe aux photos et coche la ligne « Prix de commercialisation »", async () => {
    await reachStepThree()
    fireEvent.change(
      screen.getByRole("textbox", { name: "Prix de location" }),
      {
        target: { value: "250" },
      }
    )
    fireEvent.change(screen.getByRole("textbox", { name: "Prix de vente" }), {
      target: { value: "30000" },
    })

    await next()

    await waitFor(() => expect(currentStep()).toBe("Photos"))
    await waitFor(() =>
      expect(within(checklist()).queryByText("Étape 3")).not.toBeInTheDocument()
    )
    expect(within(checklist()).getByText("Étape 4")).toBeInTheDocument()
  })

  test("couper « Bien disponible » retire la pastille « Disponible » de l'aperçu, le bien reste en ligne", async () => {
    await reachStepThree()
    const preview = screen.getByRole("complementary", {
      name: "Aperçu de la fiche",
    })
    expect(within(preview).getByText("Disponible")).toBeInTheDocument()

    click(screen.getByRole("switch", { name: "Bien disponible" }))

    await waitFor(() =>
      expect(within(preview).queryByText("Disponible")).not.toBeInTheDocument()
    )
    expect(screen.getByRole("switch", { name: "Mise en ligne" })).toBeChecked()
  })
})

describe("modification : un bien complet", () => {
  async function editVilla() {
    const property = await PropertiesMock.get(VILLA)
    const view = setup(property)
    // Les types se chargent après le premier rendu.
    await screen.findByText("Appartement · Del Perro")
    return { property, ...view }
  }

  test("l'étape 1 reprend le type et la catégorie du bien dans leurs champs", async () => {
    await editVilla()

    await waitFor(() =>
      expect(
        screen.getByRole("combobox", { name: "Type de propriété" })
      ).toHaveValue("Appartement")
    )
    expect(screen.getByRole("combobox", { name: "Catégorie" })).toHaveValue(
      "Prestige"
    )
  })

  test("l'aperçu reprend le bien : nom, type · secteur, pastilles, couverture", async () => {
    const { container } = await editVilla()

    const preview = screen.getByRole("complementary", {
      name: "Aperçu de la fiche",
    })
    expect(
      within(preview).getByText("Villa Vespucci Beach")
    ).toBeInTheDocument()
    expect(within(preview).getByText("Meublé")).toBeInTheDocument()
    expect(within(preview).getByText("Disponible")).toBeInTheDocument()
    expect(within(preview).getByText("Couverture")).toBeInTheDocument()
    expect(container.querySelector("aside img")).not.toBeNull()
  })

  test("toutes les étapes sont cochées : aucune ligne ne montre de numéro d'étape", async () => {
    await editVilla()

    expect(
      within(checklist()).queryByText(/^Étape \d$/)
    ).not.toBeInTheDocument()
    expect(within(checklist()).getAllByText(": fait")).toHaveLength(4)
  })

  test("« Continuer » parcourt les quatre étapes, le titre suit à chaque pas", async () => {
    const { onStepChange } = await editVilla()

    await next()
    await waitFor(() => expect(currentStep()).toBe("Adresse et localisation"))
    expect(card("Étape 2 sur 4 — Adresse et localisation")).toBeInTheDocument()
    expect(button("Précédent")).toBeEnabled()
    // Le rappel change par un fondu en deux temps : l'ancien sort, puis le nouveau entre.
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "Saisissez les coordonnées, ou placez le repère depuis la carte."
      )
    )

    await next()
    await waitFor(() => expect(currentStep()).toBe("Commercialisation"))
    await next()
    await waitFor(() => expect(currentStep()).toBe("Photos"))

    expect(onStepChange.mock.calls.map(([step]) => step)).toEqual([1, 2, 3])
    // Pas de rappel de règle sur l'étape des photos.
    expect(
      screen.queryByText("Au moins une photo est nécessaire pour publier.")
    ).not.toBeInTheDocument()
  })

  test("la carte de la nouvelle étape reçoit le focus", async () => {
    await editVilla()

    await next()

    await waitFor(() =>
      expect(card("Étape 2 sur 4 — Adresse et localisation")).toHaveFocus()
    )
  })

  test("à la dernière étape, « Enregistrer » remplace « Continuer »", async () => {
    await editVilla()
    await next()
    await waitFor(() => expect(currentStep()).toBe("Adresse et localisation"))
    await next()
    await waitFor(() => expect(currentStep()).toBe("Commercialisation"))
    await next()
    await waitFor(() => expect(currentStep()).toBe("Photos"))

    // Le libellé du bouton change par un fondu en deux temps (l'ancien sort, le nouveau entre) : on
    // l'attend, comme le rappel de règle, au lieu de le lire dans le même instant que le stepper.
    expect(await savingButton()).toHaveAttribute("type", "submit")
    expect(
      screen.queryByRole("button", { name: "Continuer" })
    ).not.toBeInTheDocument()
  })

  test("« Précédent » et les pastilles reviennent en arrière sans rien valider", async () => {
    await editVilla()
    await next()
    await waitFor(() => expect(currentStep()).toBe("Adresse et localisation"))
    await next()
    await waitFor(() => expect(currentStep()).toBe("Commercialisation"))

    fireEvent.click(button("Précédent"))
    await waitFor(() => expect(currentStep()).toBe("Adresse et localisation"))

    fireEvent.click(within(stepper()).getByRole("button", { name: /Le bien/ }))
    await waitFor(() => expect(currentStep()).toBe("Le bien"))
    expect(button("Précédent")).toBeDisabled()
  })

  test("un bien en modification peut sauter à n'importe quelle étape par les pastilles", async () => {
    await editVilla()

    fireEvent.click(within(stepper()).getByRole("button", { name: /Photos/ }))

    await waitFor(() => expect(currentStep()).toBe("Photos"))
    expect(await savingButton()).toBeInTheDocument()
  })

  test("Entrée avant la dernière étape avance, elle n'enregistre pas", async () => {
    const { container } = await editVilla()

    fireEvent.submit(container.querySelector("form") as HTMLFormElement)

    await waitFor(() => expect(currentStep()).toBe("Adresse et localisation"))
    expect(toast.success).not.toHaveBeenCalled()
  })

  test("« Enregistrer » à la dernière étape : toast, retour à la page et bien mis à jour", async () => {
    const { onSuccess, property } = await editVilla()
    fireEvent.click(within(stepper()).getByRole("button", { name: /Photos/ }))
    await waitFor(() => expect(currentStep()).toBe("Photos"))

    fireEvent.click(await savingButton())

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({ title: "Bien mis à jour." })
    )
    expect(onSuccess).toHaveBeenCalledTimes(1)
    const saved = await PropertiesMock.get(VILLA)
    expect(saved).toMatchObject({ name: property.name, rentalPrice: 250 })
    expect(saved.updatedAt.getTime()).toBeGreaterThanOrEqual(
      property.updatedAt.getTime()
    )
  })

  test("étape 3 : les prix et la mise en ligne du bien ; modifiés, ils s'enregistrent", async () => {
    await editVilla()
    fireEvent.click(
      within(stepper()).getByRole("button", { name: /Commercialisation/ })
    )
    const rental = await screen.findByRole("textbox", {
      name: "Prix de location",
    })

    expect(rental).toHaveValue("250")
    // Le séparateur de milliers suit la langue du navigateur : « 30,000 » ou « 30 000 ».
    expect(
      (
        screen.getByRole("textbox", {
          name: "Prix de vente",
        }) as HTMLInputElement
      ).value
    ).toMatch(/^30\D?000$/)
    expect(screen.getByRole("switch", { name: "Mise en ligne" })).toBeChecked()

    fireEvent.change(rental, { target: { value: "300" } })
    fireEvent.blur(rental)
    click(screen.getByRole("switch", { name: "Bien disponible" }))
    await waitFor(() =>
      expect(
        screen.getByRole("switch", { name: "Bien disponible" })
      ).not.toBeChecked()
    )

    fireEvent.click(within(stepper()).getByRole("button", { name: /Photos/ }))
    await waitFor(() => expect(currentStep()).toBe("Photos"))
    fireEvent.click(await savingButton())

    await waitFor(() => expect(toast.success).toHaveBeenCalled())
    expect(await PropertiesMock.get(VILLA)).toMatchObject({
      rentalPrice: 300,
      salePrice: 30000,
      isOnline: true,
      isAvailable: false,
    })
  })

  test("étape 3 : un bien à vendre seulement grise le loyer (0) ; passer en « Location et vente » l'enregistre", async () => {
    const loft = await PropertiesMock.get("mock-property-002")
    setup(loft)
    await screen.findByText("Appartement · Vinewood")
    fireEvent.click(
      within(stepper()).getByRole("button", { name: /Commercialisation/ })
    )
    const rental = await screen.findByRole("textbox", {
      name: "Prix de location",
    })

    expect(
      screen.getByRole("radio", { checked: true }).closest("label")
    ).toHaveTextContent("Vente")
    expect(rental).toBeDisabled()
    expect(rental).toHaveValue("0")

    click(screen.getByText("Location et vente"))
    await waitFor(() => expect(rental).toBeEnabled())
    // Le 0 enregistré redevient un champ vide à remplir.
    expect(rental).toHaveValue("")
    fireEvent.change(rental, { target: { value: "1800" } })
    fireEvent.blur(rental)

    fireEvent.click(within(stepper()).getByRole("button", { name: /Photos/ }))
    await waitFor(() => expect(currentStep()).toBe("Photos"))
    fireEvent.click(await savingButton())

    await waitFor(() => expect(toast.success).toHaveBeenCalled())
    expect(await PropertiesMock.get("mock-property-002")).toMatchObject({
      commercialMode: "both",
      rentalPrice: 1800,
      salePrice: 450000,
    })
  })

  test("étape 3 : passer un bien en « Vente » enregistre son loyer à 0", async () => {
    await editVilla()
    fireEvent.click(
      within(stepper()).getByRole("button", { name: /Commercialisation/ })
    )
    await screen.findByRole("textbox", { name: "Prix de location" })

    click(screen.getByText("Vente"))
    await waitFor(() =>
      expect(
        screen.getByRole("textbox", { name: "Prix de location" })
      ).toBeDisabled()
    )
    fireEvent.click(within(stepper()).getByRole("button", { name: /Photos/ }))
    await waitFor(() => expect(currentStep()).toBe("Photos"))
    fireEvent.click(await savingButton())

    await waitFor(() => expect(toast.success).toHaveBeenCalled())
    expect(await PropertiesMock.get(VILLA)).toMatchObject({
      commercialMode: "sale",
      rentalPrice: 0,
      salePrice: 30000,
    })
  })

  test("étape 2 : les coordonnées du bien, sur la carte ; modifiées, elles s'enregistrent sans arrondi, avec la vue", async () => {
    await editVilla()
    fireEvent.click(
      within(stepper()).getByRole("button", { name: /Adresse et localisation/ })
    )
    const x = await screen.findByRole("textbox", { name: "Coordonnée X" })
    const map = screen.getByRole("img", {
      name: "Emplacement du bien sur la carte",
    })

    expect(x).toHaveValue("-1265.42")
    expect(map).toHaveTextContent("[[-1265.42,-812.77]]")

    fireEvent.change(x, { target: { value: "100.45678" } })
    fireEvent.blur(x)
    await waitFor(() => expect(map).toHaveTextContent("[[100.45678,-812.77]]"))

    fireEvent.click(within(stepper()).getByRole("button", { name: /Photos/ }))
    await waitFor(() => expect(currentStep()).toBe("Photos"))
    fireEvent.click(await savingButton())

    await waitFor(() => expect(toast.success).toHaveBeenCalled())
    // Le repère change, le cadrage laissé par l'agent (centre et zoom) reste celui du bien.
    expect((await PropertiesMock.get(VILLA)).mapView).toEqual({
      x: 100.45678,
      y: -812.77,
      center: [-1266.28861003861, -811.585365853658],
      zoom: 5,
    })
  })

  test("un refus de l'API laisse le formulaire en place : toast d'erreur, pas de retour", async () => {
    const { onSuccess } = await editVilla()
    fireEvent.click(within(stepper()).getByRole("button", { name: /Photos/ }))
    await waitFor(() => expect(currentStep()).toBe("Photos"))
    const update = vi
      .spyOn(PropertiesMock, "update")
      .mockRejectedValueOnce(new Error("panne"))

    fireEvent.click(await savingButton())

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: "Impossible de mettre à jour le bien.",
        description: undefined,
      })
    )
    expect(onSuccess).not.toHaveBeenCalled()
    expect(currentStep()).toBe("Photos")
    update.mockRestore()
  })

  test("un enregistrement refusé par le schéma ramène à la première étape en erreur", async () => {
    // Un bien dont le nom (étape 1) et les photos (étape 4) manquent.
    const property = {
      ...(await PropertiesMock.get(VILLA)),
      name: "",
      photos: [],
    }
    const { onSuccess } = setup(property)
    fireEvent.click(within(stepper()).getByRole("button", { name: /Photos/ }))
    await waitFor(() => expect(currentStep()).toBe("Photos"))

    fireEvent.click(await savingButton())

    await waitFor(() => expect(currentStep()).toBe("Le bien"))
    expect(screen.getByRole("status")).toHaveClass("text-lux-alert-soft")
    expect(onSuccess).not.toHaveBeenCalled()
    expect(toast.success).not.toHaveBeenCalled()
  })

  test("la liste « Avant publication » décoche les étapes d'un bien incomplet : sans photo, pas sans adresse (facultative)", async () => {
    const property = {
      ...(await PropertiesMock.get(VILLA)),
      address: null,
      photos: [],
    }
    setup(property)

    await waitFor(() =>
      expect(
        within(checklist())
          .getAllByText(/^Étape \d$/)
          .map((tag) => tag.textContent)
      ).toEqual(["Étape 4"])
    )
  })
})

// « Enregistrer » du haut de la page, en modification (`SaveButton`) : il enregistre depuis n'importe quelle étape, après
// 1,5 s de loader, comme l'enregistrement final (même toast, même retour). Délais réels : l'attente fait partie du comportement.
describe("« Enregistrer » du haut de la page (modification)", () => {
  const sleep = (ms: number) =>
    new Promise((resolve) => setTimeout(resolve, ms))
  // « Enregistrer » du haut de la page : le premier dans le DOM (pendant l'envoi, la barre d'action dit « Enregistrement… » aussi).
  const topSave = () => screen.getAllByRole("button", { name: /^Enregistr/ })[0]

  async function editVillaFromStep1() {
    const property = await PropertiesMock.get(VILLA)
    const view = setup(property)
    await screen.findByText("Appartement · Del Perro")
    return { property, ...view }
  }

  test("il n'y a pas de bouton du haut à l'ajout : l'ajout se termine par « Publier le bien »", async () => {
    setup()
    await screen.findByRole("navigation")

    expect(
      screen.queryByRole("button", { name: /^Enregistr/ })
    ).not.toBeInTheDocument()
  })

  test("à l'étape 1 : le loader tient 1,5 s, puis l'API est appelée et le toast part, sans redirection", async () => {
    const { onSuccess } = await editVillaFromStep1()
    expect(currentStep()).toBe("Le bien")
    const update = vi.spyOn(PropertiesMock, "update")
    const start = Date.now()

    fireEvent.click(topSave())

    // Pendant l'attente : le loader, le bouton inactif, la barre d'action verrouillée, rien d'envoyé.
    await waitFor(() => expect(topSave()).toHaveAttribute("aria-busy", "true"))
    expect(topSave()).toHaveTextContent("Enregistrement…")
    expect(topSave()).toBeDisabled()
    // La barre d'action est verrouillée sans changer de libellé : l'enregistrement n'est pas le sien.
    expect(button("Continuer")).toBeDisabled()
    await sleep(1000)
    expect(update).not.toHaveBeenCalled()
    expect(toast.success).not.toHaveBeenCalled()

    await waitFor(() => expect(update).toHaveBeenCalledTimes(1), {
      timeout: 3000,
    })
    expect(Date.now() - start).toBeGreaterThanOrEqual(1400)
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({ title: "Bien mis à jour." })
    )
    // Seul « Enregistrer » du haut reste sur la page : pas de retour à la liste (`onSuccess`), le bouton se libère.
    await waitFor(() => expect(topSave()).toBeEnabled())
    expect(topSave()).toHaveTextContent("Enregistrer")
    expect(onSuccess).not.toHaveBeenCalled()
    expect(currentStep()).toBe("Le bien")
    update.mockRestore()
  })

  test("on peut enregistrer une seconde fois : la saisie est gardée et repart du bien enregistré", async () => {
    const { onSuccess } = await editVillaFromStep1()
    const name = screen.getByRole("textbox", { name: /^Nom du bien/ })
    fireEvent.change(name, { target: { value: "Villa renommée" } })

    fireEvent.click(topSave())
    await waitFor(
      () =>
        expect(toast.success).toHaveBeenCalledWith({
          title: "Bien mis à jour.",
        }),
      { timeout: 4000 }
    )
    await waitFor(() => expect(topSave()).toBeEnabled())

    // La saisie est gardée, enregistrée en base, et on est toujours sur la page.
    expect(name).toHaveValue("Villa renommée")
    expect((await PropertiesMock.get(VILLA)).name).toBe("Villa renommée")
    expect(onSuccess).not.toHaveBeenCalled()

    fireEvent.change(name, { target: { value: "Villa renommée encore" } })
    fireEvent.click(topSave())
    await waitFor(() => expect(toast.success).toHaveBeenCalledTimes(2), {
      timeout: 4000,
    })
    expect((await PropertiesMock.get(VILLA)).name).toBe("Villa renommée encore")
    expect(onSuccess).not.toHaveBeenCalled()
  })

  test("il enregistre depuis n'importe quelle étape, le bien est modifié en base", async () => {
    const { property } = await editVillaFromStep1()
    fireEvent.click(within(stepper()).getByRole("button", { name: /Photos/ }))
    await waitFor(() => expect(currentStep()).toBe("Photos"))

    fireEvent.click(topSave())

    await waitFor(
      () =>
        expect(toast.success).toHaveBeenCalledWith({
          title: "Bien mis à jour.",
        }),
      { timeout: 4000 }
    )
    const saved = await PropertiesMock.get(VILLA)
    expect(saved.updatedAt.getTime()).toBeGreaterThanOrEqual(
      property.updatedAt.getTime()
    )
  })

  test("un formulaire incomplet : retour à l'étape en erreur et toast, sans attendre ni envoyer", async () => {
    const property = { ...(await PropertiesMock.get(VILLA)), name: "" }
    setup(property)
    await screen.findByRole("navigation")
    fireEvent.click(within(stepper()).getByRole("button", { name: /Photos/ }))
    await waitFor(() => expect(currentStep()).toBe("Photos"))
    const update = vi.spyOn(PropertiesMock, "update")

    fireEvent.click(topSave())

    // Pas de loader de 1,5 s pour des erreurs : le retour est immédiat.
    await waitFor(() => expect(currentStep()).toBe("Le bien"))
    expect(toast.error).toHaveBeenCalledWith({
      title: "Enregistrement impossible.",
      description: "Complétez les champs signalés, puis réessayez.",
    })
    await waitFor(() =>
      expect(topSave()).not.toHaveAttribute("aria-busy", "true")
    )
    expect(topSave()).toBeEnabled()
    // Et rien ne part après coup.
    await sleep(1700)
    expect(update).not.toHaveBeenCalled()
    expect(toast.success).not.toHaveBeenCalled()
    update.mockRestore()
  })

  test("un refus de l'API : toast d'erreur, le formulaire reste en place, le bouton redevient disponible", async () => {
    const { onSuccess } = await editVillaFromStep1()
    const update = vi
      .spyOn(PropertiesMock, "update")
      .mockRejectedValueOnce(new Error("panne"))

    fireEvent.click(topSave())

    await waitFor(
      () =>
        expect(toast.error).toHaveBeenCalledWith({
          title: "Impossible de mettre à jour le bien.",
          description: undefined,
        }),
      { timeout: 4000 }
    )
    expect(onSuccess).not.toHaveBeenCalled()
    expect(currentStep()).toBe("Le bien")
    await waitFor(() => expect(topSave()).toBeEnabled())
    expect(topSave()).toHaveTextContent("Enregistrer")
    expect(toast.success).not.toHaveBeenCalled()
    update.mockRestore()
  })

  test("quitter la page pendant l'attente annule l'enregistrement : rien n'est encore parti", async () => {
    const { unmount } = await editVillaFromStep1()
    const update = vi.spyOn(PropertiesMock, "update")

    fireEvent.click(topSave())
    await waitFor(() => expect(topSave()).toHaveAttribute("aria-busy", "true"))
    unmount()
    await sleep(1800)

    expect(update).not.toHaveBeenCalled()
    expect(toast.success).not.toHaveBeenCalled()
    update.mockRestore()
  })
})
