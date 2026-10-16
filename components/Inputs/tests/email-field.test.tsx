import { zodResolver } from "@hookform/resolvers/zod"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { useForm } from "react-hook-form"
import { expect, test, vi } from "vitest"
import { z } from "zod"

import { EmailField } from "../email-field"

const schema = z.object({ email: z.email("Adresse email invalide.") })
type Values = z.infer<typeof schema>

function Harness({
  onValid = vi.fn(),
  autoComplete,
}: {
  onValid?: (values: Values) => void
  autoComplete?: string
}) {
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: "" },
  })
  return (
    <form onSubmit={form.handleSubmit(onValid)} noValidate>
      <EmailField
        control={form.control}
        name="email"
        label="Email"
        autoComplete={autoComplete}
      />
      <button type="submit">Envoyer</button>
    </form>
  )
}

test("règle un champ d'adresse : clavier email, ni majuscule auto ni correcteur", () => {
  render(<Harness />)
  const input = screen.getByLabelText("Email")
  expect(input).toHaveAttribute("inputmode", "email")
  expect(input).toHaveAttribute("autocapitalize", "none")
  expect(input).toHaveAttribute("spellcheck", "false")
  expect(input).toHaveAttribute("autocomplete", "email")
  // `text` : seul un champ sans type `email` permet de garder le curseur en place.
  expect(input).toHaveAttribute("type", "text")
})

test("les valeurs par défaut se redéfinissent", () => {
  render(<Harness autoComplete="username" />)
  expect(screen.getByLabelText("Email")).toHaveAttribute(
    "autocomplete",
    "username"
  )
})

test("force les minuscules à la frappe et au collage", () => {
  render(<Harness />)
  const input = screen.getByLabelText("Email")
  fireEvent.change(input, { target: { value: "Jean.DUPONT@Exemple.FR" } })
  expect(input).toHaveValue("jean.dupont@exemple.fr")
})

test("enregistre la valeur en minuscules", async () => {
  const onValid = vi.fn()
  render(<Harness onValid={onValid} />)
  fireEvent.change(screen.getByLabelText("Email"), {
    target: { value: "ADMIN@Exemple.FR" },
  })
  fireEvent.click(screen.getByRole("button", { name: "Envoyer" }))

  await waitFor(() => expect(onValid).toHaveBeenCalledTimes(1))
  expect(onValid.mock.calls[0][0]).toEqual({ email: "admin@exemple.fr" })
})

test("garde la validation du format email", async () => {
  render(<Harness />)
  fireEvent.change(screen.getByLabelText("Email"), {
    target: { value: "pas-un-email" },
  })
  fireEvent.click(screen.getByRole("button", { name: "Envoyer" }))
  expect(await screen.findByText("Adresse email invalide.")).toBeInTheDocument()
})
