import { zodResolver } from "@hookform/resolvers/zod"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { useForm } from "react-hook-form"
import { expect, test, vi } from "vitest"
import { z } from "zod"

import { SelectField, type SelectFieldProps } from "../select-field"

const OPTIONS = [
  { value: "apartment", label: "Appartement" },
  { value: "garage", label: "Garage" },
]

const schema = z.object({
  typeId: z.string().min(1, "Choisissez un type."),
})

type Values = { typeId: string }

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
} & Partial<SelectFieldProps<Values>>) {
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { typeId: defaultValue },
  })
  return (
    <form onSubmit={form.handleSubmit(onValid)} noValidate>
      <SelectField
        control={form.control}
        name="typeId"
        label="Type de bien"
        placeholder="Choisir un type"
        options={OPTIONS}
        {...props}
      />
      <button type="submit">Envoyer</button>
    </form>
  )
}

const trigger = () => screen.getByRole("combobox", { name: "Type de bien" })

test("un sélecteur nommé par son libellé, avec le texte d'attente tant que rien n'est choisi", () => {
  render(<Harness />)

  expect(trigger()).toHaveTextContent("Choisir un type")
})

test("la valeur du champ s'affiche par le libellé de son option", () => {
  render(<Harness defaultValue="garage" />)

  expect(trigger()).toHaveTextContent("Garage")
})

test("la liste propose les options ; le choix est enregistré sous sa valeur", async () => {
  const onValid = vi.fn()
  render(<Harness onValid={onValid} />)

  click(trigger())
  expect(
    (await screen.findAllByRole("option")).map((option) => option.textContent)
  ).toEqual(["Appartement", "Garage"])
  click(screen.getByRole("option", { name: "Garage" }))
  fireEvent.submit(screen.getByRole("button", { name: "Envoyer" }))

  await waitFor(() =>
    expect(onValid).toHaveBeenCalledWith(
      { typeId: "garage" },
      expect.anything()
    )
  )
})

test("sans choix, l'erreur du schéma s'affiche sous le champ et le marque invalide", async () => {
  const onValid = vi.fn()
  render(<Harness onValid={onValid} />)

  fireEvent.submit(screen.getByRole("button", { name: "Envoyer" }))

  expect(await screen.findByText("Choisissez un type.")).toBeInTheDocument()
  expect(trigger()).toHaveAttribute("aria-invalid", "true")
  expect(onValid).not.toHaveBeenCalled()
})

test("`emptyLabel` ajoute un choix qui remet le champ à vide", async () => {
  const onValid = vi.fn()
  const optional = z.object({ typeId: z.string() })
  function Optional() {
    const form = useForm<Values>({
      resolver: zodResolver(optional),
      defaultValues: { typeId: "garage" },
    })
    return (
      <form onSubmit={form.handleSubmit(onValid)} noValidate>
        <SelectField
          control={form.control}
          name="typeId"
          label="Type de bien"
          emptyLabel="Aucun"
          options={OPTIONS}
        />
        <button type="submit">Envoyer</button>
      </form>
    )
  }
  render(<Optional />)

  click(trigger())
  expect(
    (await screen.findAllByRole("option")).map((option) => option.textContent)
  ).toEqual(["Aucun", "Appartement", "Garage"])
  click(screen.getByRole("option", { name: "Aucun" }))
  fireEvent.submit(screen.getByRole("button", { name: "Envoyer" }))

  await waitFor(() =>
    expect(onValid).toHaveBeenCalledWith({ typeId: "" }, expect.anything())
  )
})

test("vide, un champ facultatif affiche son `emptyLabel`", () => {
  render(<Harness emptyLabel="Aucun" />)

  expect(trigger()).toHaveTextContent("Aucun")
})

test("`disabled` empêche d'ouvrir la liste", () => {
  render(<Harness disabled />)

  expect(trigger()).toBeDisabled()
})

test("les classes d'habillage vont au libellé et au bouton", () => {
  render(
    <Harness labelClassName="classe-label" triggerClassName="classe-bouton" />
  )

  expect(screen.getByText("Type de bien")).toHaveClass("classe-label")
  expect(trigger()).toHaveClass("classe-bouton")
})

test("`required` ajoute l'astérisque au libellé et `aria-required` au bouton", () => {
  render(<Harness required requiredClassName="classe-etoile" />)

  expect(screen.getByText("*")).toHaveClass("classe-etoile")
  expect(trigger()).toHaveAttribute("aria-required", "true")
})

test("sans `required`, ni astérisque ni `aria-required`", () => {
  render(<Harness />)

  expect(screen.queryByText("*")).not.toBeInTheDocument()
  expect(trigger()).not.toHaveAttribute("aria-required")
})
