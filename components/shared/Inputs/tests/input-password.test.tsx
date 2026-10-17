import { zodResolver } from "@hookform/resolvers/zod"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { useForm } from "react-hook-form"
import { expect, test, vi } from "vitest"
import { z } from "zod"

import { InputPassword } from "../input-password"

const schema = z.object({
  password: z.string().min(8, "8 caractères minimum."),
})
type Values = z.infer<typeof schema>

function Harness({
  showStrength,
  autoComplete,
  onValid = vi.fn(),
}: {
  showStrength?: boolean
  autoComplete?: string
  onValid?: (values: Values) => void
}) {
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { password: "" },
  })
  return (
    <form onSubmit={form.handleSubmit(onValid)} noValidate>
      <InputPassword
        control={form.control}
        name="password"
        label="Mot de passe"
        showStrength={showStrength}
        autoComplete={autoComplete}
      />
      <button type="submit">Envoyer</button>
    </form>
  )
}

test("champ masqué, avec le bouton afficher / masquer", () => {
  render(<Harness />)
  const input = screen.getByLabelText("Mot de passe")
  expect(input).toHaveAttribute("type", "password")

  fireEvent.click(
    screen.getByRole("button", { name: "Afficher le mot de passe" })
  )
  expect(input).toHaveAttribute("type", "text")
  fireEvent.click(
    screen.getByRole("button", { name: "Masquer le mot de passe" })
  )
  expect(input).toHaveAttribute("type", "password")
})

test("pas de jauge par défaut ; autocomplete « current-password »", () => {
  render(<Harness />)
  expect(screen.queryByRole("meter")).not.toBeInTheDocument()
  expect(screen.getByLabelText("Mot de passe")).toHaveAttribute(
    "autocomplete",
    "current-password"
  )
})

test("avec la jauge : autocomplete « new-password » et robustesse en direct", () => {
  render(<Harness showStrength />)
  const input = screen.getByLabelText("Mot de passe")
  expect(input).toHaveAttribute("autocomplete", "new-password")

  const meter = screen.getByRole("meter")
  expect(meter).toHaveAttribute("aria-valuetext", "Non renseigné")

  fireEvent.change(input, { target: { value: "abcdeH1!" } })
  expect(meter).toHaveAttribute("aria-valuetext", "Robuste")

  fireEvent.change(input, { target: { value: "abc" } })
  expect(meter).toHaveAttribute("aria-valuetext", "Faible")
})

test("l'autocomplete se redéfinit (champ de confirmation)", () => {
  render(<Harness autoComplete="new-password" />)
  expect(screen.getByLabelText("Mot de passe")).toHaveAttribute(
    "autocomplete",
    "new-password"
  )
})

test("la jauge n'empêche pas l'envoi : seule la longueur est exigée", async () => {
  const onValid = vi.fn()
  render(<Harness showStrength onValid={onValid} />)
  // 8 caractères, aucune majuscule, aucun chiffre, aucun caractère spécial : « Faible » mais valide.
  fireEvent.change(screen.getByLabelText("Mot de passe"), {
    target: { value: "aaaaaaaa" },
  })
  fireEvent.click(screen.getByRole("button", { name: "Envoyer" }))
  await waitFor(() => expect(onValid).toHaveBeenCalledTimes(1))
  expect(onValid.mock.calls[0][0]).toEqual({ password: "aaaaaaaa" })
})

test("sous la longueur minimale : l'erreur du schéma s'affiche, pas d'envoi", async () => {
  const onValid = vi.fn()
  render(<Harness showStrength onValid={onValid} />)
  fireEvent.change(screen.getByLabelText("Mot de passe"), {
    target: { value: "A1!" },
  })
  fireEvent.click(screen.getByRole("button", { name: "Envoyer" }))
  expect(await screen.findByText("8 caractères minimum.")).toBeInTheDocument()
  expect(onValid).not.toHaveBeenCalled()
})
