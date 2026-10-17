import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { beforeEach, expect, test, vi } from "vitest"

const submitEmailChange = vi.hoisted(() => vi.fn())
const router = vi.hoisted(() => ({ refresh: vi.fn() }))
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }))

vi.mock("../services/submit", () => ({ submitEmailChange }))
vi.mock("next/navigation", () => ({ useRouter: () => router }))
vi.mock("@/lib/toaster", () => ({ toast }))

import { ChangeEmailForm } from "../components/form/change-email-form"

const CURRENT = "dominic.weston@dynasty8.us"

function fill(email?: string, password?: string) {
  if (email !== undefined)
    fireEvent.change(screen.getByLabelText("Nouvelle adresse e-mail"), {
      target: { value: email },
    })
  if (password !== undefined)
    fireEvent.change(screen.getByLabelText("Mot de passe actuel"), {
      target: { value: password },
    })
}

const submit = () =>
  fireEvent.click(
    screen.getByRole("button", { name: "Mettre à jour l'e-mail" })
  )

beforeEach(() => {
  vi.resetAllMocks()
})

test("affiche l'adresse actuelle et précise que le changement est immédiat", () => {
  render(<ChangeEmailForm currentEmail={CURRENT} />)
  expect(screen.getByText(CURRENT)).toBeInTheDocument()
  expect(screen.getByText(/aucun e-mail de confirmation/i)).toBeInTheDocument()
  expect(screen.getByLabelText("Mot de passe actuel")).toHaveAttribute(
    "type",
    "password"
  )
})

test("bloque l'envoi d'un formulaire vide ou d'une adresse mal formée", async () => {
  render(<ChangeEmailForm currentEmail={CURRENT} />)
  submit()
  expect(
    await screen.findByText("Saisissez la nouvelle adresse e-mail.")
  ).toBeInTheDocument()
  expect(
    screen.getByText("Saisissez votre mot de passe actuel.")
  ).toBeInTheDocument()

  fill("pas-un-email", "secret")
  submit()
  expect(await screen.findByText("Adresse email invalide.")).toBeInTheDocument()
  expect(submitEmailChange).not.toHaveBeenCalled()
})

test("réussite : adresse en minuscules envoyée, notification, champs vidés, page relue", async () => {
  submitEmailChange.mockResolvedValue({ ok: true })
  render(<ChangeEmailForm currentEmail={CURRENT} />)
  fill("  Nouvelle@Dynasty8.US", "secret")
  submit()

  await waitFor(() => expect(router.refresh).toHaveBeenCalled())
  expect(submitEmailChange).toHaveBeenCalledWith({
    newEmail: "nouvelle@dynasty8.us",
    currentPassword: "secret",
  })
  expect(toast.success).toHaveBeenCalledWith(
    expect.objectContaining({
      title: "Adresse e-mail mise à jour",
      description: expect.stringContaining("nouvelle@dynasty8.us"),
    })
  )
  expect(screen.getByLabelText("Nouvelle adresse e-mail")).toHaveValue("")
  expect(screen.getByLabelText("Mot de passe actuel")).toHaveValue("")
})

test("refus du serveur : alerte, mot de passe vidé, adresse conservée", async () => {
  submitEmailChange.mockResolvedValue({
    ok: false,
    message: "Cette adresse e-mail est déjà utilisée.",
  })
  render(<ChangeEmailForm currentEmail={CURRENT} />)
  fill("autre@dynasty8.us", "secret")
  submit()

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Cette adresse e-mail est déjà utilisée."
  )
  expect(screen.getByLabelText("Mot de passe actuel")).toHaveValue("")
  expect(screen.getByLabelText("Nouvelle adresse e-mail")).toHaveValue(
    "autre@dynasty8.us"
  )
  expect(toast.success).not.toHaveBeenCalled()
})
