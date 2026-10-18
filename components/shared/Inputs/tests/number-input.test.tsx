import { fireEvent, render, screen } from "@testing-library/react"
import { useState } from "react"
import { expect, test, vi } from "vitest"

import { NumberInput, type NumberInputProps } from "../number-input"

// Un parent qui garde la valeur, comme le fait le formulaire.
function Harness({
  initial = null,
  onChange = vi.fn(),
  ...props
}: {
  initial?: number | null
  onChange?: (value: number | null) => void
} & Partial<NumberInputProps>) {
  const [value, setValue] = useState<number | null>(initial)
  return (
    <>
      <NumberInput
        value={value}
        onValueChange={(next) => {
          setValue(next)
          onChange(next)
        }}
        aria-label="Capacité"
        {...props}
      />
      <output data-testid="value">{String(value)}</output>
    </>
  )
}

// Base UI incrémente à l'appui (`pointerdown`) et traite un `click` sans appui préalable comme une
// activation au clavier : un seul des deux suffit, les deux ensemble compteraient deux pas.
function click(element: HTMLElement) {
  fireEvent.click(element)
}

const input = () => screen.getByRole("textbox", { name: "Capacité" })
const value = () => screen.getByTestId("value").textContent

test("un champ nommé par `aria-label`, vide quand la valeur est `null`", () => {
  render(<Harness />)

  expect(input()).toHaveValue("")
})

test("affiche la valeur du parent", () => {
  render(<Harness initial={250} />)

  expect(input()).toHaveValue("250")
})

test("la saisie remonte un nombre, jamais du texte", () => {
  const onChange = vi.fn()
  render(<Harness onChange={onChange} />)

  fireEvent.change(input(), { target: { value: "250" } })

  expect(onChange).toHaveBeenLastCalledWith(250)
  expect(value()).toBe("250")
})

test("vider le champ remonte `null`", () => {
  render(<Harness initial={250} />)

  fireEvent.change(input(), { target: { value: "" } })

  expect(value()).toBe("null")
})

test("le préfixe et le suffixe entourent la valeur, sans être lus comme du texte du champ", () => {
  render(<Harness initial={250} prefix="$" suffix="kg" />)

  expect(screen.getByText("$")).toHaveAttribute("aria-hidden", "true")
  expect(screen.getByText("kg")).toHaveAttribute("aria-hidden", "true")
  expect(input()).toHaveValue("250")
})

test("sans `steppers`, pas de flèches ; avec, elles changent la valeur du `step`", () => {
  const { rerender } = render(<Harness initial={10} />)
  expect(
    screen.queryByRole("button", { name: "Augmenter" })
  ).not.toBeInTheDocument()

  rerender(<Harness initial={10} steppers step={5} />)
  click(screen.getByRole("button", { name: "Augmenter" }))
  expect(value()).toBe("15")
  click(screen.getByRole("button", { name: "Diminuer" }))
  click(screen.getByRole("button", { name: "Diminuer" }))
  expect(value()).toBe("5")
})

test("les flèches du clavier changent la valeur", () => {
  render(<Harness initial={10} />)

  fireEvent.keyDown(input(), { key: "ArrowUp" })

  expect(value()).toBe("11")
})

test("`min` et `max` bornent les flèches", () => {
  render(<Harness initial={1} min={1} max={2} steppers />)

  click(screen.getByRole("button", { name: "Diminuer" }))
  expect(value()).toBe("1")
  click(screen.getByRole("button", { name: "Augmenter" }))
  click(screen.getByRole("button", { name: "Augmenter" }))
  expect(value()).toBe("2")
})

test("`invalid` marque le champ et son cadre", () => {
  render(<Harness invalid />)

  expect(input()).toHaveAttribute("aria-invalid", "true")
  expect(input().closest("[data-invalid]")).not.toBeNull()
})

test("`onBlur` est appelé en quittant le champ", () => {
  const onBlur = vi.fn()
  render(<Harness onBlur={onBlur} />)

  fireEvent.blur(input())

  expect(onBlur).toHaveBeenCalledTimes(1)
})

test("`disabled` bloque le champ", () => {
  render(<Harness disabled />)

  expect(input()).toBeDisabled()
})

test("les classes vont au cadre, au texte saisi et au suffixe", () => {
  render(
    <Harness
      suffix="kg"
      className="classe-cadre"
      inputClassName="classe-saisie"
      suffixClassName="classe-suffixe"
    />
  )

  expect(input()).toHaveClass("classe-saisie")
  expect(input().closest("[data-slot], div")).not.toBeNull()
  expect(document.querySelector(".classe-cadre")).not.toBeNull()
  expect(screen.getByText("kg")).toHaveClass("classe-suffixe")
})
