import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { beforeEach, expect, test, vi } from "vitest"

const submitPasswordChange = vi.hoisted(() => vi.fn())
const router = vi.hoisted(() => ({ refresh: vi.fn() }))
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }))

vi.mock("../services/submit", () => ({ submitPasswordChange }))
vi.mock("next/navigation", () => ({ useRouter: () => router }))
vi.mock("@/lib/toaster", () => ({ toast }))

import { ChangePasswordForm } from "../components/form/change-password-form"

const AGE = "Modifié pour la dernière fois il y a 3 mois."
const NEW = "nouveau-mot-de-passe"

function fill(values: { next?: string; confirm?: string }) {
  const set = (label: string, value?: string) => {
    if (value !== undefined)
      fireEvent.change(screen.getByLabelText(label), { target: { value } })
  }
  set("Nouveau mot de passe", values.next)
  set("Confirmer le nouveau mot de passe", values.confirm)
}

const submit = () =>
  fireEvent.click(
    screen.getByRole("button", { name: "Changer le mot de passe" })
  )

beforeEach(() => {
  vi.resetAllMocks()
})

test("affiche les deux champs masqués, l'ancienneté et la jauge", () => {
  render(<ChangePasswordForm passwordAgeLabel={AGE} />)
  for (const label of [
    "Nouveau mot de passe",
    "Confirmer le nouveau mot de passe",
  ]) {
    expect(screen.getByLabelText(label)).toHaveAttribute("type", "password")
  }
  expect(screen.getByText(AGE)).toBeInTheDocument()
  expect(screen.getByRole("meter")).toHaveAttribute(
    "aria-valuetext",
    "Non renseigné"
  )
})

// La règle : la session suffit, le mot de passe actuel n'est jamais demandé.
test("ne demande pas le mot de passe actuel", () => {
  render(<ChangePasswordForm passwordAgeLabel={AGE} />)
  expect(screen.queryByLabelText("Mot de passe actuel")).not.toBeInTheDocument()
  expect(screen.queryByText(/mot de passe actuel/i)).not.toBeInTheDocument()
  // Deux champs seulement : le nouveau mot de passe et sa confirmation.
  expect(document.querySelectorAll("input[type='password']")).toHaveLength(2)
})

test("le nouveau mot de passe et sa confirmation suffisent à envoyer", async () => {
  submitPasswordChange.mockResolvedValue({ ok: true })
  render(<ChangePasswordForm passwordAgeLabel={AGE} />)
  fill({ next: NEW, confirm: NEW })
  submit()

  await waitFor(() => expect(submitPasswordChange).toHaveBeenCalledTimes(1))
  expect(screen.queryByText(/mot de passe actuel/i)).not.toBeInTheDocument()
})

test("la jauge suit le nouveau mot de passe", () => {
  render(<ChangePasswordForm passwordAgeLabel={AGE} />)
  fill({ confirm: "nouveauH1!" })
  expect(screen.getByRole("meter")).toHaveAttribute(
    "aria-valuetext",
    "Non renseigné"
  )
  fill({ next: "nouveauH1!" })
  expect(screen.getByRole("meter")).toHaveAttribute("aria-valuetext", "Robuste")
})

test("bloque l'envoi d'un formulaire vide, sans réclamer le mot de passe actuel", async () => {
  render(<ChangePasswordForm passwordAgeLabel={AGE} />)
  submit()
  expect(await screen.findByText("8 caractères minimum.")).toBeInTheDocument()
  expect(
    screen.getByText("Confirmez le nouveau mot de passe.")
  ).toBeInTheDocument()
  expect(
    screen.queryByText("Saisissez votre mot de passe actuel.")
  ).not.toBeInTheDocument()
  expect(submitPasswordChange).not.toHaveBeenCalled()
})

test("refuse une confirmation différente", async () => {
  render(<ChangePasswordForm passwordAgeLabel={AGE} />)
  fill({ next: NEW, confirm: "autre-chose-ici" })
  submit()
  expect(
    await screen.findByText("Les mots de passe ne correspondent pas.")
  ).toBeInTheDocument()
  expect(submitPasswordChange).not.toHaveBeenCalled()
})

test("un mot de passe « faible » mais de 8 caractères n'est pas bloqué", async () => {
  submitPasswordChange.mockResolvedValue({ ok: true })
  render(<ChangePasswordForm passwordAgeLabel={AGE} />)
  fill({ next: "aaaaaaaa", confirm: "aaaaaaaa" })
  expect(screen.getByRole("meter")).toHaveAttribute("aria-valuetext", "Faible")
  submit()
  await waitFor(() => expect(submitPasswordChange).toHaveBeenCalledTimes(1))
})

test("réussite : aucun mot de passe actuel envoyé, notification, champs vidés, page relue", async () => {
  submitPasswordChange.mockResolvedValue({ ok: true })
  render(<ChangePasswordForm passwordAgeLabel={AGE} />)
  fill({ next: NEW, confirm: NEW })
  submit()

  await waitFor(() => expect(router.refresh).toHaveBeenCalled())
  expect(submitPasswordChange).toHaveBeenCalledWith({
    newPassword: NEW,
    confirmPassword: NEW,
  })
  expect(submitPasswordChange.mock.calls[0][0]).not.toHaveProperty(
    "currentPassword"
  )
  expect(toast.success).toHaveBeenCalledWith(
    expect.objectContaining({ title: "Mot de passe modifié" })
  )
  expect(screen.getByLabelText("Nouveau mot de passe")).toHaveValue("")
  expect(
    screen.getByLabelText("Confirmer le nouveau mot de passe")
  ).toHaveValue("")
})

test("refus du serveur : alerte, saisie conservée pour réessayer", async () => {
  submitPasswordChange.mockResolvedValue({
    ok: false,
    message: "Votre session a expiré. Reconnectez-vous.",
  })
  render(<ChangePasswordForm passwordAgeLabel={AGE} />)
  fill({ next: NEW, confirm: NEW })
  submit()

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Votre session a expiré. Reconnectez-vous."
  )
  expect(screen.getByLabelText("Nouveau mot de passe")).toHaveValue(NEW)
  expect(toast.success).not.toHaveBeenCalled()
  expect(router.refresh).not.toHaveBeenCalled()
})
