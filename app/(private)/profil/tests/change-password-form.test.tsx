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

function fill(values: { current?: string; next?: string; confirm?: string }) {
  const set = (label: string, value?: string) => {
    if (value !== undefined)
      fireEvent.change(screen.getByLabelText(label), { target: { value } })
  }
  set("Mot de passe actuel", values.current)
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

test("affiche les trois champs masqués, l'ancienneté et la jauge", () => {
  render(<ChangePasswordForm passwordAgeLabel={AGE} />)
  for (const label of [
    "Mot de passe actuel",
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

test("la jauge suit le nouveau mot de passe, pas les autres champs", () => {
  render(<ChangePasswordForm passwordAgeLabel={AGE} />)
  fill({ current: "ancien-mot-de-passe" })
  expect(screen.getByRole("meter")).toHaveAttribute(
    "aria-valuetext",
    "Non renseigné"
  )
  fill({ next: "nouveauH1!" })
  expect(screen.getByRole("meter")).toHaveAttribute("aria-valuetext", "Robuste")
})

test("bloque l'envoi d'un formulaire vide", async () => {
  render(<ChangePasswordForm passwordAgeLabel={AGE} />)
  submit()
  expect(
    await screen.findByText("Saisissez votre mot de passe actuel.")
  ).toBeInTheDocument()
  expect(screen.getByText("8 caractères minimum.")).toBeInTheDocument()
  expect(
    screen.getByText("Confirmez le nouveau mot de passe.")
  ).toBeInTheDocument()
  expect(submitPasswordChange).not.toHaveBeenCalled()
})

test("refuse une confirmation différente", async () => {
  render(<ChangePasswordForm passwordAgeLabel={AGE} />)
  fill({
    current: "ancien",
    next: "nouveau-mot-de-passe",
    confirm: "autre-chose-ici",
  })
  submit()
  expect(
    await screen.findByText("Les mots de passe ne correspondent pas.")
  ).toBeInTheDocument()
  expect(submitPasswordChange).not.toHaveBeenCalled()
})

test("un mot de passe « faible » mais de 8 caractères n'est pas bloqué", async () => {
  submitPasswordChange.mockResolvedValue({ ok: true })
  render(<ChangePasswordForm passwordAgeLabel={AGE} />)
  fill({ current: "ancien", next: "aaaaaaaa", confirm: "aaaaaaaa" })
  expect(screen.getByRole("meter")).toHaveAttribute("aria-valuetext", "Faible")
  submit()
  await waitFor(() => expect(submitPasswordChange).toHaveBeenCalledTimes(1))
})

test("réussite : notification, champs vidés, page relue", async () => {
  submitPasswordChange.mockResolvedValue({ ok: true })
  render(<ChangePasswordForm passwordAgeLabel={AGE} />)
  fill({
    current: "ancien",
    next: "nouveau-mot-de-passe",
    confirm: "nouveau-mot-de-passe",
  })
  submit()

  await waitFor(() => expect(router.refresh).toHaveBeenCalled())
  expect(submitPasswordChange).toHaveBeenCalledWith({
    currentPassword: "ancien",
    newPassword: "nouveau-mot-de-passe",
    confirmPassword: "nouveau-mot-de-passe",
  })
  expect(toast.success).toHaveBeenCalledWith(
    expect.objectContaining({ title: "Mot de passe modifié" })
  )
  expect(screen.getByLabelText("Mot de passe actuel")).toHaveValue("")
  expect(screen.getByLabelText("Nouveau mot de passe")).toHaveValue("")
})

test("refus du serveur : alerte, mot de passe actuel vidé, le reste conservé", async () => {
  submitPasswordChange.mockResolvedValue({
    ok: false,
    message: "Mot de passe actuel incorrect.",
  })
  render(<ChangePasswordForm passwordAgeLabel={AGE} />)
  fill({
    current: "faux",
    next: "nouveau-mot-de-passe",
    confirm: "nouveau-mot-de-passe",
  })
  submit()

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Mot de passe actuel incorrect."
  )
  expect(screen.getByLabelText("Mot de passe actuel")).toHaveValue("")
  expect(screen.getByLabelText("Nouveau mot de passe")).toHaveValue(
    "nouveau-mot-de-passe"
  )
  expect(toast.success).not.toHaveBeenCalled()
  expect(router.refresh).not.toHaveBeenCalled()
})
