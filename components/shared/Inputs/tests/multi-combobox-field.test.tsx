import { zodResolver } from "@hookform/resolvers/zod"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { useForm } from "react-hook-form"
import { expect, test, vi } from "vitest"
import { z } from "zod"

import {
  MultiComboboxField,
  type MultiComboboxFieldProps,
} from "../multi-combobox-field"

const OPTIONS = [
  { value: "sale", label: "Taxe de vente", detail: "+ 7 %" },
  {
    value: "land",
    label: "Taxe foncière",
    description: "Sur le terrain",
    detail: "+ 3 %",
  },
  { value: "luxury", label: "Taxe de luxe", detail: "+ 10 %" },
]

const schema = z.object({
  taxIds: z.array(z.string()).min(1, "Choisissez au moins une taxe."),
})

type Values = { taxIds: string[] }

// Les listes de Base UI réagissent aux événements de pointeur complets.
function click(element: HTMLElement) {
  fireEvent.pointerDown(element)
  fireEvent.mouseDown(element)
  fireEvent.pointerUp(element)
  fireEvent.mouseUp(element)
  fireEvent.click(element)
}

function Harness({
  defaultValue = [],
  onValid = vi.fn(),
  ...props
}: {
  defaultValue?: string[]
  onValid?: (values: Values) => void
} & Partial<MultiComboboxFieldProps<Values>>) {
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { taxIds: defaultValue },
  })
  return (
    <form onSubmit={form.handleSubmit(onValid)} noValidate>
      <MultiComboboxField
        control={form.control}
        name="taxIds"
        label="Taxes"
        placeholder="Choisir des taxes"
        emptyText="Aucune taxe trouvée"
        removeLabel={(option) => `Retirer ${option.label}`}
        options={OPTIONS}
        {...props}
      />
      <button type="submit">Envoyer</button>
    </form>
  )
}

const input = () => screen.getByRole("combobox", { name: "Taxes" })
const optionLabels = () =>
  screen.getAllByRole("option").map((option) => option.textContent)

test("un champ nommé par son libellé, avec le texte d'attente tant que rien n'est choisi", () => {
  render(<Harness />)

  expect(input()).toHaveValue("")
  expect(input()).toHaveAttribute("placeholder", "Choisir des taxes")
  expect(
    screen.queryByRole("button", { name: /^Retirer / })
  ).not.toBeInTheDocument()
})

test("les valeurs du champ s'affichent en jetons, dans leur ordre", () => {
  render(<Harness defaultValue={["land", "sale"]} />)

  const chips = screen.getAllByRole("button", { name: /^Retirer / })
  expect(chips.map((chip) => chip.getAttribute("aria-label"))).toEqual([
    "Retirer Taxe foncière",
    "Retirer Taxe de vente",
  ])
  // Le jeton porte le nom et le complément.
  expect(screen.getByText("Taxe foncière + 3 %")).toBeInTheDocument()
  // Le texte d'attente n'a plus lieu d'être.
  expect(input()).toHaveAttribute("placeholder", "")
})

test("la liste montre le nom, la description et le complément de chaque option", async () => {
  render(<Harness />)

  click(input())

  const land = await screen.findByRole("option", { name: /Taxe foncière/ })
  expect(land).toHaveTextContent("Sur le terrain")
  expect(land).toHaveTextContent("+ 3 %")
  expect(optionLabels()).toHaveLength(3)
})

test("choisir des options les ajoute, dans l'ordre des choix, sous leurs valeurs", async () => {
  const onValid = vi.fn()
  render(<Harness onValid={onValid} />)

  click(input())
  click(await screen.findByRole("option", { name: /Taxe de luxe/ }))
  click(await screen.findByRole("option", { name: /Taxe de vente/ }))
  // La liste reste ouverte après un choix et masque le reste de la page : Échap la ferme.
  fireEvent.keyDown(input(), { key: "Escape" })
  await waitFor(() =>
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument()
  )
  fireEvent.submit(screen.getByRole("button", { name: "Envoyer" }))

  await waitFor(() =>
    expect(onValid).toHaveBeenCalledWith(
      { taxIds: ["luxury", "sale"] },
      expect.anything()
    )
  )
})

test("la croix d'un jeton retire son option", async () => {
  const onValid = vi.fn()
  render(<Harness defaultValue={["sale", "land"]} onValid={onValid} />)

  click(screen.getByRole("button", { name: "Retirer Taxe de vente" }))
  await waitFor(() =>
    expect(
      screen.queryByRole("button", { name: "Retirer Taxe de vente" })
    ).not.toBeInTheDocument()
  )
  fireEvent.submit(screen.getByRole("button", { name: "Envoyer" }))

  await waitFor(() =>
    expect(onValid).toHaveBeenCalledWith(
      { taxIds: ["land"] },
      expect.anything()
    )
  )
})

test("taper filtre la liste, sans tenir compte de la casse ni des accents", async () => {
  render(<Harness />)

  click(input())
  fireEvent.change(input(), { target: { value: "FONCIERE" } })

  await waitFor(() => expect(optionLabels()).toHaveLength(1))
  expect(optionLabels()[0]).toContain("Taxe foncière")
})

test("une recherche sans résultat affiche le texte « vide »", async () => {
  render(<Harness />)

  click(input())
  fireEvent.change(input(), { target: { value: "zzz" } })

  expect(await screen.findByText("Aucune taxe trouvée")).toBeInTheDocument()
  expect(screen.queryAllByRole("option")).toHaveLength(0)
})

test("sans choix, l'erreur du schéma s'affiche sous le champ et le marque invalide", async () => {
  render(<Harness required />)

  fireEvent.submit(screen.getByRole("button", { name: "Envoyer" }))

  expect(
    await screen.findByText("Choisissez au moins une taxe.")
  ).toBeInTheDocument()
  expect(input()).toHaveAttribute("aria-invalid", "true")
  expect(input()).toHaveAttribute("aria-required", "true")
})

test("une aide est reliée au champ", () => {
  render(<Harness hint="Elles s'ajoutent au prix." />)

  const hint = screen.getByText("Elles s'ajoutent au prix.")
  expect(input().getAttribute("aria-describedby")).toContain(hint.id)
})

test("sans limite, tous les jetons s'affichent", () => {
  render(<Harness defaultValue={["sale", "land", "luxury"]} />)

  expect(screen.getAllByRole("button", { name: /^Retirer / })).toHaveLength(3)
  expect(
    document.querySelector("[data-slot=multi-combobox-overflow]")
  ).toBeNull()
})

test("`maxVisibleChips` : les choix au-delà se résument en « +N », ils restent faits", async () => {
  const onValid = vi.fn()
  render(
    <Harness
      defaultValue={["sale", "land", "luxury"]}
      maxVisibleChips={1}
      overflowLabel={(count) => `+${count} autres`}
      onValid={onValid}
    />
  )

  expect(screen.getAllByRole("button", { name: /^Retirer / })).toHaveLength(1)
  expect(
    screen.getByRole("button", { name: "Retirer Taxe de vente" })
  ).toBeInTheDocument()
  expect(screen.getByText("+2 autres")).toBeInTheDocument()

  // Les choix cachés sont toujours dans la valeur du champ.
  fireEvent.submit(screen.getByRole("button", { name: "Envoyer" }))
  await waitFor(() =>
    expect(onValid).toHaveBeenCalledWith(
      { taxIds: ["sale", "land", "luxury"] },
      expect.anything()
    )
  )
})

test("`maxVisibleChips` : sous la limite, aucun résumé", () => {
  render(<Harness defaultValue={["sale"]} maxVisibleChips={3} />)

  expect(screen.getAllByRole("button", { name: /^Retirer / })).toHaveLength(1)
  expect(
    document.querySelector("[data-slot=multi-combobox-overflow]")
  ).toBeNull()
})
