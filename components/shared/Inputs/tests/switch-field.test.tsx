import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { useForm } from "react-hook-form"
import { expect, test, vi } from "vitest"

import { SwitchField, type SwitchFieldProps } from "../switch-field"

type Values = { isPublished: boolean }

// Les cases et interrupteurs de Base UI réagissent aux événements de pointeur complets.
function click(element: HTMLElement) {
  fireEvent.pointerDown(element)
  fireEvent.mouseDown(element)
  fireEvent.pointerUp(element)
  fireEvent.mouseUp(element)
  fireEvent.click(element)
}

function Harness({
  defaultValue = false,
  onValid = vi.fn(),
  ...props
}: {
  defaultValue?: boolean
  onValid?: (values: Values) => void
} & Partial<SwitchFieldProps<Values>>) {
  const form = useForm<Values>({ defaultValues: { isPublished: defaultValue } })
  return (
    <form onSubmit={form.handleSubmit(onValid)} noValidate>
      <SwitchField
        control={form.control}
        name="isPublished"
        label="Bien publié"
        {...props}
      />
      <button type="submit">Envoyer</button>
    </form>
  )
}

const toggle = () => screen.getByRole("switch", { name: "Bien publié" })

test("un interrupteur nommé par son libellé, éteint tant que la valeur est fausse", () => {
  render(<Harness />)

  expect(toggle()).not.toBeChecked()
})

test("la valeur du champ allume l'interrupteur", () => {
  render(<Harness defaultValue />)

  expect(toggle()).toBeChecked()
})

test("cliquer bascule la valeur, qui est enregistrée", async () => {
  const onValid = vi.fn()
  render(<Harness onValid={onValid} />)

  click(toggle())
  await waitFor(() => expect(toggle()).toBeChecked())
  fireEvent.submit(screen.getByRole("button", { name: "Envoyer" }))

  await waitFor(() =>
    expect(onValid).toHaveBeenCalledWith(
      { isPublished: true },
      expect.anything()
    )
  )
})

test("cliquer sur le texte de la carte bascule aussi l'interrupteur", async () => {
  render(<Harness hint="Visible dans le catalogue." />)

  click(screen.getByText("Visible dans le catalogue."))

  await waitFor(() => expect(toggle()).toBeChecked())
})

test("l'explication est reliée à l'interrupteur", () => {
  render(<Harness hint="Visible dans le catalogue." />)

  const hint = screen.getByText("Visible dans le catalogue.")
  expect(toggle()).toHaveAttribute("aria-describedby", hint.id)
})

test("`disabled` bloque l'interrupteur : cliquer ne le bascule pas", () => {
  render(<Harness disabled />)

  // Base UI rend un `<span role="switch">` : l'état se lit dans `aria-disabled`.
  expect(toggle()).toHaveAttribute("aria-disabled", "true")
  click(toggle())
  expect(toggle()).not.toBeChecked()
})

test("les classes d'habillage vont à la carte, au libellé et à l'explication", () => {
  render(
    <Harness
      hint="Explication"
      className="classe-carte"
      labelClassName="classe-label"
      hintClassName="classe-explication"
    />
  )

  expect(screen.getByText("Bien publié").closest("label")).toHaveClass(
    "classe-carte"
  )
  expect(screen.getByText("Bien publié")).toHaveClass("classe-label")
  expect(screen.getByText("Explication")).toHaveClass("classe-explication")
})

test("`size` règle la taille de l'interrupteur (`lg` : celui de la maquette du back-office)", () => {
  render(<Harness size="lg" />)

  expect(toggle()).toHaveAttribute("data-size", "lg")
})

test("sans `size`, l'interrupteur garde sa taille par défaut", () => {
  render(<Harness />)

  expect(toggle()).toHaveAttribute("data-size", "default")
})
