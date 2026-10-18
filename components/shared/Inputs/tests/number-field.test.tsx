import { zodResolver } from "@hookform/resolvers/zod"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { useForm, useWatch } from "react-hook-form"
import { describe, expect, test } from "vitest"
import { z } from "zod"

import { NumberField } from "../number-field"

// Deux nombres qui vont ensemble : l'un sans l'autre est refusé, sous celui qui manque.
const schema = z
  .object({
    x: z.number().min(-10, "Trop petit.").nullable(),
    y: z.number().nullable(),
  })
  .superRefine((value, ctx) => {
    if ((value.x === null) !== (value.y === null)) {
      ctx.addIssue({
        code: "custom",
        path: [value.x === null ? "x" : "y"],
        message: "Les deux, ou aucun.",
      })
    }
  })
type Values = z.infer<typeof schema>

function Harness({
  defaults = { x: null, y: null },
  required,
  hint,
  disabled,
  disabledValue,
}: {
  defaults?: Values
  required?: boolean
  hint?: string
  disabled?: boolean
  disabledValue?: number | null
}) {
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    mode: "onChange",
    defaultValues: defaults,
  })
  const values = useWatch({ control: form.control })
  return (
    <form noValidate>
      <NumberField
        control={form.control}
        name="x"
        label="Coordonnée X"
        prefix="X"
        required={required}
        hint={hint}
        disabled={disabled}
        disabledValue={disabledValue}
        deps={["y"]}
        locale="en-US"
        format={{ maximumFractionDigits: 2, useGrouping: false }}
        className="classe-cadre"
        labelClassName="classe-libelle"
      />
      <NumberField
        control={form.control}
        name="y"
        label="Coordonnée Y"
        deps={["x"]}
        locale="en-US"
      />
      <button type="button" onClick={() => void form.trigger()}>
        Valider
      </button>
      <output data-testid="values">{JSON.stringify(values)}</output>
    </form>
  )
}

const field = (name: string) => screen.getByRole("textbox", { name })
const values = () =>
  JSON.parse(screen.getByTestId("values").textContent ?? "{}") as Values

function type(element: HTMLElement, text: string) {
  fireEvent.change(element, { target: { value: text } })
  fireEvent.blur(element)
}

describe("NumberField", () => {
  test("le libellé nomme le champ, la valeur du formulaire s'affiche au format demandé", () => {
    render(<Harness defaults={{ x: -1265.42, y: -812.77 }} />)

    expect(field("Coordonnée X")).toHaveValue("-1265.42")
    expect(screen.getByText("Coordonnée X")).toHaveClass("classe-libelle")
    expect(screen.getByText("X")).toBeInTheDocument()
  })

  test("la saisie devient un nombre dans le formulaire, un champ vidé devient `null`", async () => {
    render(<Harness />)

    type(field("Coordonnée X"), "140.87")
    await waitFor(() => expect(values().x).toBe(140.87))

    type(field("Coordonnée X"), "")
    await waitFor(() => expect(values().x).toBeNull())
  })

  test("`required` : astérisque et `aria-required` ; `hint` relié au champ", () => {
    render(<Harness required hint="Coordonnées du jeu" />)

    expect(screen.getByText("*")).toBeInTheDocument()
    expect(field("Coordonnée X")).toHaveAttribute("aria-required", "true")
    expect(field("Coordonnée X")).toHaveAccessibleDescription(
      "Coordonnées du jeu"
    )
  })

  test("l'erreur du schéma s'affiche sous le champ et lui est reliée", async () => {
    render(<Harness defaults={{ x: null, y: 4 }} />)

    fireEvent.click(screen.getByRole("button", { name: "Valider" }))

    expect(await screen.findByText("Les deux, ou aucun.")).toBeInTheDocument()
    expect(field("Coordonnée X")).toHaveAttribute("aria-invalid", "true")
    expect(field("Coordonnée X")).toHaveAccessibleDescription(
      "Les deux, ou aucun."
    )
  })

  test("`deps` : changer un champ revalide l'autre, dont l'erreur s'efface", async () => {
    render(<Harness defaults={{ x: 3, y: null }} />)
    fireEvent.click(screen.getByRole("button", { name: "Valider" }))
    expect(await screen.findByText("Les deux, ou aucun.")).toBeInTheDocument()

    // L'erreur est sous Y ; c'est X que l'on vide.
    type(field("Coordonnée X"), "")

    await waitFor(() =>
      expect(screen.queryByText("Les deux, ou aucun.")).not.toBeInTheDocument()
    )
  })

  test("`disabled` : le champ est bloqué et montre `disabledValue`, la valeur du formulaire reste", async () => {
    const { rerender } = render(
      <Harness defaults={{ x: 12, y: null }} disabled disabledValue={0} />
    )

    expect(field("Coordonnée X")).toBeDisabled()
    expect(field("Coordonnée X")).toHaveValue("0")
    expect(values().x).toBe(12)

    // Réactivé, il retrouve sa valeur.
    rerender(<Harness defaults={{ x: 12, y: null }} />)
    await waitFor(() => expect(field("Coordonnée X")).toBeEnabled())
    expect(field("Coordonnée X")).toHaveValue("12")
  })

  test("`disabled` sans `disabledValue` garde la valeur du formulaire à l'écran", () => {
    render(<Harness defaults={{ x: 12, y: null }} disabled />)

    expect(field("Coordonnée X")).toBeDisabled()
    expect(field("Coordonnée X")).toHaveValue("12")
  })

  test("`disabled` : un champ désactivé ne montre plus son erreur, réactivé il la montre", async () => {
    const defaults = { x: null, y: 4 }
    const { rerender } = render(<Harness defaults={defaults} />)
    fireEvent.click(screen.getByRole("button", { name: "Valider" }))
    // L'erreur est celle de X (« Les deux, ou aucun. »).
    expect(await screen.findByText("Les deux, ou aucun.")).toBeInTheDocument()
    expect(field("Coordonnée X")).toHaveAttribute("aria-invalid", "true")

    rerender(<Harness defaults={defaults} disabled />)
    await waitFor(() => expect(field("Coordonnée X")).toBeDisabled())
    expect(screen.queryByText("Les deux, ou aucun.")).not.toBeInTheDocument()
    expect(field("Coordonnée X")).not.toHaveAttribute("aria-invalid", "true")

    rerender(<Harness defaults={defaults} />)
    expect(await screen.findByText("Les deux, ou aucun.")).toBeInTheDocument()
  })
})
