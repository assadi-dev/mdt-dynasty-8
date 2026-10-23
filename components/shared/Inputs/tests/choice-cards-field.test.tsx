import { zodResolver } from "@hookform/resolvers/zod"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { useForm } from "react-hook-form"
import { expect, test, vi } from "vitest"
import { z } from "zod"

import {
  ChoiceCardsField,
  type ChoiceCardsFieldProps,
} from "../choice-cards-field"

const OPTIONS = [
  { value: "none", label: "Pas de coffre", description: "Aucun stockage" },
  {
    value: "onRequest",
    label: "Sur demande",
    description: "Selon la négociation",
  },
  { value: "chest", label: "Avec coffre" },
]

const schema = z.object({
  storageType: z.enum(["none", "onRequest", "chest"], "Choisissez un coffre."),
})

type Values = z.infer<typeof schema>

// Les cartes (boutons radio) de Base UI réagissent aux événements de pointeur complets.
function click(element: HTMLElement) {
  fireEvent.pointerDown(element)
  fireEvent.mouseDown(element)
  fireEvent.pointerUp(element)
  fireEvent.mouseUp(element)
  fireEvent.click(element)
}

function Harness({
  defaultValue = "",
  onValid = vi.fn(),
  ...props
}: {
  defaultValue?: string
  onValid?: (values: Values) => void
} & Partial<ChoiceCardsFieldProps<Values>>) {
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    // `""` : aucune carte choisie, comme un champ pas encore renseigné.
    defaultValues: { storageType: defaultValue as Values["storageType"] },
  })
  return (
    <form onSubmit={form.handleSubmit(onValid)} noValidate>
      <ChoiceCardsField
        control={form.control}
        name="storageType"
        label="Coffre de stockage"
        options={OPTIONS}
        {...props}
      />
      <button type="submit">Envoyer</button>
    </form>
  )
}

const group = () =>
  screen.getByRole("radiogroup", { name: "Coffre de stockage" })

test("un groupe nommé, une carte par choix avec son titre et sa description", () => {
  render(<Harness />)

  expect(group()).toBeInTheDocument()
  expect(screen.getAllByRole("radio")).toHaveLength(3)
  for (const title of ["Pas de coffre", "Sur demande", "Avec coffre"]) {
    expect(screen.getByRole("radio", { name: new RegExp(title) })).toBeVisible()
  }
  expect(screen.getByText("Aucun stockage")).toBeInTheDocument()
  expect(screen.getByText("Selon la négociation")).toBeInTheDocument()
})

test("rien n'est choisi tant que la valeur est vide", () => {
  render(<Harness />)

  for (const radio of screen.getAllByRole("radio")) {
    expect(radio).not.toBeChecked()
  }
})

test("la valeur du champ coche la carte correspondante", () => {
  render(<Harness defaultValue="onRequest" />)

  expect(screen.getByRole("radio", { name: /Sur demande/ })).toBeChecked()
  expect(screen.getByRole("radio", { name: /Pas de coffre/ })).not.toBeChecked()
})

test("cliquer une carte la choisit, et le choix est enregistré", async () => {
  const onValid = vi.fn()
  render(<Harness onValid={onValid} />)

  click(screen.getByText("Avec coffre"))
  await waitFor(() =>
    expect(screen.getByRole("radio", { name: /Avec coffre/ })).toBeChecked()
  )
  fireEvent.submit(screen.getByRole("button", { name: "Envoyer" }))

  await waitFor(() =>
    expect(onValid).toHaveBeenCalledWith(
      { storageType: "chest" },
      expect.anything()
    )
  )
})

test("choisir une autre carte décoche la précédente", async () => {
  render(<Harness defaultValue="none" />)

  click(screen.getByText("Sur demande"))

  await waitFor(() =>
    expect(screen.getByRole("radio", { name: /Sur demande/ })).toBeChecked()
  )
  expect(screen.getByRole("radio", { name: /Pas de coffre/ })).not.toBeChecked()
})

test("sans choix, l'erreur du schéma s'affiche sous le groupe, qui est marqué invalide", async () => {
  const onValid = vi.fn()
  render(<Harness onValid={onValid} />)

  fireEvent.submit(screen.getByRole("button", { name: "Envoyer" }))

  const message = await screen.findByText("Choisissez un coffre.")
  expect(group()).toHaveAttribute("aria-invalid", "true")
  expect(group()).toHaveAttribute("aria-describedby", message.id)
  expect(onValid).not.toHaveBeenCalled()
})

test("un groupe obligatoire porte l'astérisque et `aria-required`", () => {
  render(<Harness required />)

  expect(screen.getByText("*")).toHaveAttribute("aria-hidden", "true")
  expect(group()).toHaveAttribute("aria-required", "true")
})

test("les classes d'habillage vont aux cartes, à leurs titres et au libellé", () => {
  render(
    <Harness
      labelClassName="classe-libelle"
      cardClassName="classe-carte"
      titleClassName="classe-titre"
      descriptionClassName="classe-description"
      indicatorClassName="classe-rond"
    />
  )

  expect(screen.getByText("Coffre de stockage")).toHaveClass("classe-libelle")
  const title = screen.getByText("Pas de coffre")
  expect(title).toHaveClass("classe-titre")
  expect(title.closest("label")).toHaveClass("classe-carte")
  expect(screen.getByText("Aucun stockage")).toHaveClass("classe-description")
  expect(document.querySelector(".classe-rond")).not.toBeNull()
})

test("trois colonnes par défaut à partir de `sm`, réglables", () => {
  const { rerender } = render(<Harness />)
  expect(group()).toHaveClass("sm:grid-cols-3")

  rerender(<Harness columns={2} />)
  expect(group()).toHaveClass("sm:grid-cols-2")
})

test("par défaut, un rond de sélection à gauche et pas de coche", () => {
  const { container } = render(<Harness />)

  expect(container.querySelector("svg.lucide-circle-check")).toBeNull()
  // Le point qui remplit le rond : un par carte.
  expect(container.querySelectorAll("span.scale-0")).toHaveLength(3)
})

test("`indicator=\"check\"` : une coche à droite du titre à la place du rond, et l'icône de l'option", () => {
  const options = OPTIONS.map((option) => ({
    ...option,
    icon: <svg data-testid={`icon-${option.value}`} />,
  }))
  const { container } = render(
    <Harness
      options={options}
      indicator="check"
      iconClassName="classe-icone"
      checkClassName="classe-coche"
    />
  )

  const card = screen.getByText("Pas de coffre").closest("label")
  expect(card?.querySelectorAll("svg.lucide-circle-check")).toHaveLength(1)
  expect(container.querySelectorAll("svg.lucide-circle-check")).toHaveLength(3)
  expect(container.querySelector("svg.lucide-circle-check")).toHaveClass(
    "classe-coche",
    "ml-auto"
  )
  // Plus de rond de sélection (son point de remplissage a disparu).
  expect(container.querySelectorAll("span.scale-0")).toHaveLength(0)
  // L'icône précède le titre et porte sa classe.
  expect(screen.getByTestId("icon-none").parentElement).toHaveClass(
    "classe-icone"
  )
  expect(screen.getByTestId("icon-none").parentElement).toHaveAttribute(
    "aria-hidden",
    "true"
  )
})

test('`indicator="check"` : choisir une carte garde le comportement radio', async () => {
  render(<Harness indicator="check" />)

  click(screen.getByText("Sur demande"))

  await waitFor(() =>
    expect(
      screen.getByRole("radio", { checked: true }).closest("label")
    ).toHaveTextContent("Sur demande")
  )
})
