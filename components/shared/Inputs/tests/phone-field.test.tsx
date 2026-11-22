import { fireEvent, render, screen } from "@testing-library/react"
import { useForm } from "react-hook-form"
import { expect, test, vi } from "vitest"

import { PhoneField } from "../phone-field"

type Values = { phone: string }

function Harness({
  onValid = vi.fn(),
  icon,
  className,
  prefixClassName,
}: {
  onValid?: (values: Values) => void
  icon?: React.ReactNode
  className?: string
  prefixClassName?: string
}) {
  const form = useForm<Values>({ defaultValues: { phone: "" } })
  return (
    <form onSubmit={form.handleSubmit(onValid)}>
      <PhoneField
        control={form.control}
        name="phone"
        label="Téléphone"
        icon={icon}
        className={className}
        prefixClassName={prefixClassName}
      />
      <button type="submit">Envoyer</button>
    </form>
  )
}

const input = () => screen.getByLabelText("Téléphone") as HTMLInputElement
const type = (value: string) => fireEvent.change(input(), { target: { value } })

test("le préfixe « 555- » est écrit dans le champ, verrouillé, sans fond, en texte atténué", () => {
  render(<Harness />)
  const prefix = screen.getByText("555-")
  expect(prefix).toHaveAttribute("aria-hidden", "true")
  expect(prefix).toHaveClass(
    "text-muted-foreground",
    "pointer-events-none",
    "select-none"
  )
  // Pas de pastille : aucune classe de fond sur le préfixe.
  expect(prefix.className).not.toMatch(/(^|\s)bg-/)
  // Il n'est pas dans l'input : on ne peut ni l'effacer ni le sélectionner.
  expect(input().value).toBe("")
})

test("`prefixClassName` habille le texte du préfixe", () => {
  render(<Harness prefixClassName="text-muted-foreground" />)
  expect(screen.getByText("555-")).toHaveClass("text-muted-foreground")
})

test("un champ numérique sans limite : type tel, clavier numérique, aucun maxLength", () => {
  render(<Harness />)
  expect(input()).toHaveAttribute("type", "tel")
  expect(input()).toHaveAttribute("inputmode", "numeric")
  expect(input()).toHaveAttribute("autocomplete", "off")
  expect(input()).toHaveAttribute("placeholder", "0000")
  // Un `maxLength` couperait un numéro entier collé avant que son préfixe ne soit retiré.
  expect(input()).not.toHaveAttribute("maxlength")
})

test("seuls les chiffres sont gardés : lettres, espaces et séparateurs sont ignorés", () => {
  render(<Harness />)
  type("17a2-8 9")
  expect(input().value).toBe("17289")
  type("abc")
  expect(input().value).toBe("")
})

test("aucune limite de longueur à la saisie", () => {
  render(<Harness />)
  type("123456789012345678901234567890")
  expect(input().value).toBe("123456789012345678901234567890")
})

test("les zéros du début sont gardés", () => {
  render(<Harness />)
  type("0042")
  expect(input().value).toBe("0042")
})

test("un numéro entier collé perd son préfixe, déjà à l'écran", () => {
  render(<Harness />)
  for (const [pasted, kept] of [
    ["555-1728", "1728"],
    ["(555) 0101", "0101"],
    ["555 4242", "4242"],
  ]) {
    type(pasted)
    expect(input().value).toBe(kept)
  }
})

test("un numéro qui commence par 555 se tape chiffre après chiffre sans rien perdre", () => {
  render(<Harness />)
  let typed = ""
  for (const digit of "5551728") {
    typed += digit
    type(typed)
  }
  expect(input().value).toBe("5551728")
})

test("le champ enregistre ce qui suit le préfixe, pas le numéro entier : le formulaire le complète à l'envoi", async () => {
  const onValid = vi.fn()
  render(<Harness onValid={onValid} />)
  type("555-1728")
  fireEvent.submit(screen.getByRole("button", { name: "Envoyer" }))
  await vi.waitFor(() => expect(onValid).toHaveBeenCalled())
  expect(onValid.mock.calls[0][0]).toEqual({ phone: "1728" })
})

test("la place du préfixe est réservée à gauche du texte, avec ou sans icône", () => {
  const { unmount } = render(<Harness icon={<svg />} className="h-11" />)
  expect(input()).toHaveClass("h-11", "pl-[69px]")
  expect(input()).not.toHaveClass("pl-8.75")
  unmount()

  render(<Harness />)
  expect(input()).toHaveClass("pl-[46px]")
})
