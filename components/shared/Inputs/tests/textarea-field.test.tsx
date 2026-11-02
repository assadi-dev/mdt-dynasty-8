import { zodResolver } from "@hookform/resolvers/zod"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { useForm } from "react-hook-form"
import { expect, test, vi } from "vitest"
import { z } from "zod"

import { TextareaField, type TextareaFieldProps } from "../textarea-field"

const schema = z.object({
  description: z.string().min(5, "Au moins 5 caractères."),
})

type Values = { description: string }

function Harness({
  defaultValue = "",
  onValid = vi.fn(),
  ...props
}: {
  defaultValue?: string
  onValid?: (values: Values) => void
} & Partial<TextareaFieldProps<Values>>) {
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { description: defaultValue },
  })
  return (
    <form onSubmit={form.handleSubmit(onValid)} noValidate>
      <TextareaField
        control={form.control}
        name="description"
        label="Description"
        {...props}
      />
      <button type="submit">Envoyer</button>
    </form>
  )
}

test("une zone de texte nommée par son libellé, avec la valeur du champ", () => {
  render(<Harness defaultValue="Un loft lumineux" />)

  expect(screen.getByLabelText("Description")).toHaveValue("Un loft lumineux")
  expect(screen.getByLabelText("Description").tagName).toBe("TEXTAREA")
})

test("la saisie est enregistrée dans le champ", async () => {
  const onValid = vi.fn()
  render(<Harness onValid={onValid} />)

  fireEvent.change(screen.getByLabelText("Description"), {
    target: { value: "Vue sur la mer" },
  })
  fireEvent.submit(screen.getByRole("button", { name: "Envoyer" }))

  await waitFor(() =>
    expect(onValid).toHaveBeenCalledWith(
      { description: "Vue sur la mer" },
      expect.anything()
    )
  )
})

test("l'erreur du schéma s'affiche sous le champ, qui est marqué invalide et relié à elle", async () => {
  render(<Harness defaultValue="abc" />)

  fireEvent.submit(screen.getByRole("button", { name: "Envoyer" }))

  const message = await screen.findByText("Au moins 5 caractères.")
  const textarea = screen.getByLabelText("Description")
  expect(textarea).toHaveAttribute("aria-invalid", "true")
  expect(textarea).toHaveAttribute("aria-describedby", message.id)
})

test("les props natives (`rows`, `maxLength`, `placeholder`) et les classes sont transmises", () => {
  render(
    <Harness
      rows={7}
      maxLength={120}
      placeholder="Décrivez le bien"
      className="classe-zone"
      labelClassName="classe-label"
    />
  )

  const textarea = screen.getByLabelText("Description")
  expect(textarea).toHaveAttribute("rows", "7")
  expect(textarea).toHaveAttribute("maxlength", "120")
  expect(textarea).toHaveAttribute("placeholder", "Décrivez le bien")
  expect(textarea).toHaveClass("classe-zone")
  expect(screen.getByText("Description")).toHaveClass("classe-label")
})

test("une ligne d'aide sous la zone, reliée à elle ; l'erreur s'y ajoute sans la remplacer", async () => {
  render(<Harness hint="Styles, types de biens ou d'événements." />)

  const textarea = screen.getByRole("textbox", { name: "Description" })
  const hint = screen.getByText("Styles, types de biens ou d'événements.")
  expect(textarea.getAttribute("aria-describedby")).toBe(hint.id)

  fireEvent.click(screen.getByRole("button", { name: "Envoyer" }))
  const error = await screen.findByText("Au moins 5 caractères.")
  await waitFor(() =>
    expect(textarea.getAttribute("aria-describedby")).toBe(
      `${hint.id} ${error.id}`
    )
  )
})
