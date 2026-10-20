import { zodResolver } from "@hookform/resolvers/zod"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { useForm } from "react-hook-form"
import { expect, test, vi } from "vitest"
import { z } from "zod"

import { ComboboxField, type ComboboxFieldProps } from "../combobox-field"

const OPTIONS = [
  { value: "residential", label: "Résidentiel" },
  { value: "commercial", label: "Commercial" },
  { value: "prestige", label: "Prestige" },
]

const schema = z.object({
  categoryId: z.string().min(1, "Choisissez une catégorie."),
})

type Values = { categoryId: string }

// Les listes de Base UI réagissent aux événements de pointeur complets.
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
} & Partial<ComboboxFieldProps<Values>>) {
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { categoryId: defaultValue },
  })
  return (
    <form onSubmit={form.handleSubmit(onValid)} noValidate>
      <ComboboxField
        control={form.control}
        name="categoryId"
        label="Catégorie"
        placeholder="Choisir une catégorie"
        emptyText="Aucun résultat"
        options={OPTIONS}
        {...props}
      />
      <button type="submit">Envoyer</button>
    </form>
  )
}

const input = () => screen.getByRole("combobox", { name: "Catégorie" })
const optionLabels = () =>
  screen.getAllByRole("option").map((option) => option.textContent)

test("un champ nommé par son libellé, avec le texte d'attente tant que rien n'est choisi", () => {
  render(<Harness />)

  expect(input()).toHaveValue("")
  expect(input()).toHaveAttribute("placeholder", "Choisir une catégorie")
})

test("la valeur du champ s'affiche par le libellé de son option", () => {
  render(<Harness defaultValue="prestige" />)

  expect(input()).toHaveValue("Prestige")
})

test("la liste propose toutes les options à l'ouverture", async () => {
  render(<Harness />)

  click(input())

  await screen.findByRole("option", { name: "Commercial" })
  expect(optionLabels()).toEqual(["Résidentiel", "Commercial", "Prestige"])
})

test("choisir une option l'enregistre sous sa valeur et l'affiche dans le champ", async () => {
  const onValid = vi.fn()
  render(<Harness onValid={onValid} />)

  click(input())
  click(await screen.findByRole("option", { name: "Commercial" }))
  await waitFor(() => expect(input()).toHaveValue("Commercial"))
  fireEvent.submit(screen.getByRole("button", { name: "Envoyer" }))

  await waitFor(() =>
    expect(onValid).toHaveBeenCalledWith(
      { categoryId: "commercial" },
      expect.anything()
    )
  )
})

test("taper filtre la liste, sans tenir compte de la casse ni des accents", async () => {
  render(<Harness />)

  click(input())
  fireEvent.change(input(), { target: { value: "residentiel" } })

  await waitFor(() => expect(optionLabels()).toEqual(["Résidentiel"]))
})

test("une recherche sans résultat affiche le texte « vide »", async () => {
  render(<Harness />)

  click(input())
  fireEvent.change(input(), { target: { value: "zzz" } })

  expect(await screen.findByText("Aucun résultat")).toBeInTheDocument()
  expect(screen.queryAllByRole("option")).toHaveLength(0)
})

test("sans choix, l'erreur du schéma s'affiche sous le champ et le marque invalide", async () => {
  const onValid = vi.fn()
  render(<Harness onValid={onValid} />)

  fireEvent.submit(screen.getByRole("button", { name: "Envoyer" }))

  const message = await screen.findByText("Choisissez une catégorie.")
  expect(input()).toHaveAttribute("aria-invalid", "true")
  expect(input()).toHaveAttribute("aria-describedby", message.id)
  expect(onValid).not.toHaveBeenCalled()
})

test("un champ obligatoire porte l'astérisque et `aria-required`", () => {
  render(<Harness required requiredClassName="classe-etoile" />)

  expect(screen.getByText("*")).toHaveClass("classe-etoile")
  expect(input()).toHaveAttribute("aria-required", "true")
})

test("sans `required`, ni astérisque ni `aria-required`", () => {
  render(<Harness />)

  expect(screen.queryByText("*")).not.toBeInTheDocument()
  expect(input()).not.toHaveAttribute("aria-required")
})

test("`clearable` : une croix efface le choix et la valeur revient à vide", async () => {
  const onValid = vi.fn()
  const optional = z.object({ categoryId: z.string() })
  function Optional() {
    const form = useForm<Values>({
      resolver: zodResolver(optional),
      defaultValues: { categoryId: "prestige" },
    })
    return (
      <form onSubmit={form.handleSubmit(onValid)} noValidate>
        <ComboboxField
          control={form.control}
          name="categoryId"
          label="Catégorie"
          emptyText="Aucun résultat"
          options={OPTIONS}
          clearable
        />
        <button type="submit">Envoyer</button>
      </form>
    )
  }
  render(<Optional />)
  expect(input()).toHaveValue("Prestige")

  click(document.querySelector('[data-slot="combobox-clear"]') as HTMLElement)
  await waitFor(() => expect(input()).toHaveValue(""))
  fireEvent.submit(screen.getByRole("button", { name: "Envoyer" }))

  await waitFor(() =>
    expect(onValid).toHaveBeenCalledWith({ categoryId: "" }, expect.anything())
  )
})

test("sans `clearable`, pas de croix", () => {
  render(<Harness defaultValue="prestige" />)

  expect(document.querySelector('[data-slot="combobox-clear"]')).toBeNull()
})

test("`disabled` bloque le champ", () => {
  render(<Harness disabled />)

  expect(input()).toBeDisabled()
})

test("les classes d'habillage vont au libellé et au cadre du champ", () => {
  render(
    <Harness labelClassName="classe-libelle" inputClassName="classe-cadre" />
  )

  expect(screen.getByText("Catégorie")).toHaveClass("classe-libelle")
  expect(input().closest('[data-slot="input-group"]')).toHaveClass(
    "classe-cadre"
  )
})
