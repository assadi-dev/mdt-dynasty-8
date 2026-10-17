import { zodResolver } from "@hookform/resolvers/zod"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { useForm, type Resolver } from "react-hook-form"
import { expect, test, vi } from "vitest"
import { z } from "zod"

import { RadioGroupField } from "../radio-group-field"

const OPTIONS = [
  { value: "male", label: "Homme" },
  { value: "female", label: "Femme" },
]

const optional = z.object({ gender: z.enum(["male", "female"]).nullish() })
const required = z.object({
  gender: z.enum(["male", "female"], "Choisissez le genre."),
})

type Values = { gender?: "male" | "female" | null }

function Harness({
  schema = optional,
  defaultValue = null,
  onValid = vi.fn(),
}: {
  schema?: typeof optional | typeof required
  defaultValue?: "male" | "female" | null
  onValid?: (values: Values) => void
}) {
  const form = useForm<Values>({
    resolver: zodResolver(schema) as unknown as Resolver<Values>,
    defaultValues: { gender: defaultValue },
  })
  return (
    <form onSubmit={form.handleSubmit(onValid)} noValidate>
      <RadioGroupField
        control={form.control}
        name="gender"
        label="Genre"
        options={OPTIONS}
        optionClassName="classe-option"
        labelClassName="classe-label"
      />
      <button type="submit">Envoyer</button>
    </form>
  )
}

test("un groupe nommé, une option par choix, rien de coché au départ", () => {
  render(<Harness />)
  const group = screen.getByRole("radiogroup", { name: "Genre" })
  expect(group).toBeInTheDocument()
  expect(screen.getByText("Genre")).toHaveClass("classe-label")
  const radios = screen.getAllByRole("radio")
  expect(radios.map((radio) => radio.getAttribute("aria-checked"))).toEqual([
    "false",
    "false",
  ])
  expect(screen.getByText("Homme").closest("label")).toHaveClass(
    "classe-option"
  )
})

test("cocher une option la sélectionne et décoche l'autre", () => {
  render(<Harness />)
  fireEvent.click(screen.getByRole("radio", { name: "Femme" }))
  expect(screen.getByRole("radio", { name: "Femme" })).toHaveAttribute(
    "aria-checked",
    "true"
  )
  expect(screen.getByRole("radio", { name: "Homme" })).toHaveAttribute(
    "aria-checked",
    "false"
  )
  fireEvent.click(screen.getByRole("radio", { name: "Homme" }))
  expect(screen.getByRole("radio", { name: "Homme" })).toHaveAttribute(
    "aria-checked",
    "true"
  )
})

test("cliquer sur le texte de l'option la coche", () => {
  render(<Harness />)
  fireEvent.click(screen.getByText("Femme"))
  expect(screen.getByRole("radio", { name: "Femme" })).toHaveAttribute(
    "aria-checked",
    "true"
  )
})

test("la valeur par défaut est cochée", () => {
  render(<Harness defaultValue="male" />)
  expect(screen.getByRole("radio", { name: "Homme" })).toHaveAttribute(
    "aria-checked",
    "true"
  )
})

test("envoie la valeur de l'option cochée", async () => {
  const onValid = vi.fn()
  render(<Harness onValid={onValid} />)
  fireEvent.click(screen.getByRole("radio", { name: "Femme" }))
  fireEvent.click(screen.getByRole("button", { name: "Envoyer" }))
  await waitFor(() => expect(onValid).toHaveBeenCalledTimes(1))
  expect(onValid.mock.calls[0][0]).toEqual({ gender: "female" })
})

test("champ facultatif : envoi possible sans rien cocher", async () => {
  const onValid = vi.fn()
  render(<Harness onValid={onValid} />)
  fireEvent.click(screen.getByRole("button", { name: "Envoyer" }))
  await waitFor(() => expect(onValid).toHaveBeenCalledTimes(1))
  expect(onValid.mock.calls[0][0]).toEqual({ gender: null })
})

test("champ obligatoire : l'erreur s'affiche, liée au groupe, et disparaît une fois coché", async () => {
  const onValid = vi.fn()
  render(<Harness schema={required} onValid={onValid} />)
  fireEvent.click(screen.getByRole("button", { name: "Envoyer" }))

  const error = await screen.findByText("Choisissez le genre.")
  const group = screen.getByRole("radiogroup", { name: "Genre" })
  expect(group).toHaveAttribute("aria-invalid", "true")
  expect(group.getAttribute("aria-describedby")).toBe(error.id)
  expect(onValid).not.toHaveBeenCalled()

  fireEvent.click(screen.getByRole("radio", { name: "Homme" }))
  fireEvent.click(screen.getByRole("button", { name: "Envoyer" }))
  await waitFor(() => expect(onValid).toHaveBeenCalledTimes(1))
})
