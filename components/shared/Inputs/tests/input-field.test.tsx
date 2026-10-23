import { zodResolver } from "@hookform/resolvers/zod"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { useForm } from "react-hook-form"
import { expect, test, vi } from "vitest"
import { z } from "zod"

import { InputField } from "../input-field"

const schema = z.object({
  email: z.email("Email invalide."),
  password: z.string().min(1, "Mot de passe requis."),
})
type Values = z.infer<typeof schema>

function Harness({
  onValid = vi.fn(),
}: {
  onValid?: (values: Values) => void
}) {
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  })
  return (
    <form onSubmit={form.handleSubmit(onValid)} noValidate>
      <InputField
        control={form.control}
        name="email"
        label="Email"
        type="email"
        placeholder="prenom.nom@dynasty8.us"
        className="classe-input"
        labelClassName="classe-label"
        errorClassName="classe-erreur"
      />
      <InputField
        control={form.control}
        name="password"
        label="Mot de passe"
        type="password"
      />
      <button type="submit">Envoyer</button>
    </form>
  )
}

test("associe chaque label à son input et transmet les props natives", () => {
  render(<Harness />)
  const email = screen.getByLabelText("Email")
  expect(email).toHaveAttribute("type", "email")
  expect(email).toHaveAttribute("placeholder", "prenom.nom@dynasty8.us")
  expect(email).toHaveAttribute("name", "email")
  expect(email).toHaveClass("classe-input")
  expect(screen.getByText("Email")).toHaveClass("classe-label")
  // Deux champs sur la page : leurs identifiants ne se télescopent pas.
  expect(screen.getByLabelText("Mot de passe").id).not.toBe(email.id)
})

test("n'affiche aucune erreur tant que le formulaire n'est pas soumis", () => {
  render(<Harness />)
  expect(screen.getByLabelText("Email")).toHaveAttribute(
    "aria-invalid",
    "false"
  )
  expect(screen.queryByText("Email invalide.")).not.toBeInTheDocument()
})

test("affiche l'erreur de validation et la relie à l'input", async () => {
  const onValid = vi.fn()
  render(<Harness onValid={onValid} />)
  fireEvent.change(screen.getByLabelText("Email"), {
    target: { value: "pas-un-email" },
  })
  fireEvent.click(screen.getByRole("button", { name: "Envoyer" }))

  const message = await screen.findByText("Email invalide.")
  const email = screen.getByLabelText("Email")
  expect(email).toHaveAttribute("aria-invalid", "true")
  expect(email).toHaveAttribute("aria-describedby", message.id)
  expect(message).toHaveClass("classe-erreur")
  expect(onValid).not.toHaveBeenCalled()
})

test("envoie les valeurs saisies une fois valides", async () => {
  const onValid = vi.fn()
  render(<Harness onValid={onValid} />)
  fireEvent.change(screen.getByLabelText("Email"), {
    target: { value: "jean.dupont@dynasty8.us" },
  })
  fireEvent.change(screen.getByLabelText("Mot de passe"), {
    target: { value: "secret" },
  })
  fireEvent.click(screen.getByRole("button", { name: "Envoyer" }))

  await waitFor(() => expect(onValid).toHaveBeenCalledTimes(1))
  expect(onValid.mock.calls[0][0]).toEqual({
    email: "jean.dupont@dynasty8.us",
    password: "secret",
  })
})

test("le champ mot de passe se démasque, pas le champ email", () => {
  render(<Harness />)
  const password = screen.getByLabelText("Mot de passe")
  expect(password).toHaveAttribute("type", "password")

  fireEvent.click(
    screen.getByRole("button", { name: "Afficher le mot de passe" })
  )
  expect(password).toHaveAttribute("type", "text")
  expect(
    screen.getByRole("button", { name: "Masquer le mot de passe" })
  ).toHaveAttribute("aria-pressed", "true")

  fireEvent.click(
    screen.getByRole("button", { name: "Masquer le mot de passe" })
  )
  expect(password).toHaveAttribute("type", "password")

  // Un seul bouton œil sur la page : le champ email n'en a pas.
  expect(screen.getAllByRole("button", { name: /mot de passe/ })).toHaveLength(
    1
  )
})

function TransformHarness({
  onValid,
}: {
  onValid: (values: { code: string }) => void
}) {
  const form = useForm<{ code: string }>({ defaultValues: { code: "" } })
  return (
    <form onSubmit={form.handleSubmit(onValid)}>
      <InputField
        control={form.control}
        name="code"
        label="Code"
        transform={(value) => value.toUpperCase()}
      />
      <button type="submit">Envoyer</button>
    </form>
  )
}

test("`transform` réécrit la saisie : affichée et enregistrée transformée", async () => {
  const onValid = vi.fn()
  render(<TransformHarness onValid={onValid} />)
  fireEvent.change(screen.getByLabelText("Code"), { target: { value: "ab-c" } })
  expect(screen.getByLabelText("Code")).toHaveValue("AB-C")

  fireEvent.click(screen.getByRole("button", { name: "Envoyer" }))
  await waitFor(() => expect(onValid).toHaveBeenCalledTimes(1))
  expect(onValid.mock.calls[0][0]).toEqual({ code: "AB-C" })
})

// --- Astérisque, aide et complément de libellé (formulaires de page du back-office) ---

function PageFieldHarness(
  props: Partial<React.ComponentProps<typeof InputField<{ summary: string }>>>
) {
  const form = useForm<{ summary: string }>({
    resolver: zodResolver(
      z.object({ summary: z.string().min(1, "Obligatoire.") })
    ),
    defaultValues: { summary: "" },
  })
  return (
    <form onSubmit={form.handleSubmit(vi.fn())} noValidate>
      <InputField
        control={form.control}
        name="summary"
        label="Accroche"
        {...props}
      />
      <button type="submit">Envoyer</button>
    </form>
  )
}

test("`required` ajoute l'astérisque au libellé et `aria-required` au champ", () => {
  render(<PageFieldHarness required requiredClassName="classe-etoile" />)

  expect(screen.getByText("*")).toHaveClass("classe-etoile")
  expect(screen.getByRole("textbox", { name: "Accroche" })).toHaveAttribute(
    "aria-required",
    "true"
  )
})

test("sans `required`, ni astérisque ni `aria-required`", () => {
  render(<PageFieldHarness />)

  expect(screen.queryByText("*")).not.toBeInTheDocument()
  expect(screen.getByRole("textbox", { name: "Accroche" })).not.toHaveAttribute(
    "aria-required"
  )
})

test("`hint` s'affiche sous le champ et lui est relié", () => {
  render(<PageFieldHarness hint="Phrase courte" hintClassName="classe-aide" />)

  const hint = screen.getByText("Phrase courte")
  expect(hint).toHaveClass("classe-aide")
  expect(screen.getByRole("textbox", { name: "Accroche" })).toHaveAttribute(
    "aria-describedby",
    hint.id
  )
})

test("l'aide et l'erreur sont toutes deux reliées au champ quand il est invalide", async () => {
  render(<PageFieldHarness hint="Phrase courte" />)

  fireEvent.submit(screen.getByRole("button", { name: "Envoyer" }))

  const error = await screen.findByText("Obligatoire.")
  const hint = screen.getByText("Phrase courte")
  expect(screen.getByRole("textbox", { name: "Accroche" })).toHaveAttribute(
    "aria-describedby",
    `${hint.id} ${error.id}`
  )
})

test("`labelAddon` se place à droite du libellé", () => {
  render(<PageFieldHarness labelAddon={<span>0 / 50</span>} />)

  const label = screen.getByText("Accroche")
  const addon = screen.getByText("0 / 50")
  expect(label.parentElement).toBe(addon.parentElement)
})

test("`icon` se place dans le champ, décorative, et décale le texte", () => {
  render(<PageFieldHarness icon={<svg data-testid="icone" />} />)

  const icon = screen.getByTestId("icone")
  expect(icon.parentElement).toHaveAttribute("aria-hidden", "true")
  expect(screen.getByRole("textbox", { name: "Accroche" })).toHaveClass(
    "pl-8.75"
  )
})

test("sans `icon`, le texte garde sa marge", () => {
  render(<PageFieldHarness />)

  expect(screen.getByRole("textbox", { name: "Accroche" })).not.toHaveClass(
    "pl-8.75"
  )
})

test("`prefix` se place dans le champ, après l'icône, là où commencerait le texte saisi", () => {
  render(
    <PageFieldHarness
      icon={<svg data-testid="icone" />}
      prefix={<span data-testid="prefixe">555-</span>}
    />
  )

  const prefix = screen.getByTestId("prefixe")
  // Dans le champ, pas à côté : même conteneur que l'input.
  expect(prefix.parentElement?.parentElement).toBe(
    screen.getByRole("textbox", { name: "Accroche" }).parentElement
  )
  expect(prefix.parentElement).toHaveClass("absolute", "left-8.75")
})

test("sans icône, le préfixe est à 12 px du bord", () => {
  render(<PageFieldHarness prefix={<span data-testid="prefixe">555-</span>} />)
  expect(screen.getByTestId("prefixe").parentElement).toHaveClass("left-3")
})

test("avec un préfixe, la marge de l'icône n'est plus posée : c'est l'appelant qui réserve la place du préfixe", () => {
  render(
    <PageFieldHarness
      icon={<svg />}
      prefix={<span>555-</span>}
      className="pl-[69px]"
    />
  )
  const input = screen.getByRole("textbox", { name: "Accroche" })
  expect(input).toHaveClass("pl-[69px]")
  expect(input).not.toHaveClass("pl-8.75")
})

test("`prefix` n'est pas l'attribut HTML du même nom : rien n'en tombe sur l'input", () => {
  render(<PageFieldHarness prefix={<span>555-</span>} />)
  expect(screen.getByRole("textbox", { name: "Accroche" })).not.toHaveAttribute(
    "prefix"
  )
})
