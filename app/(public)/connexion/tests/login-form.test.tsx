import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { beforeEach, expect, test, vi } from "vitest"

const signInEmail = vi.hoisted(() => vi.fn())
const router = vi.hoisted(() => ({ replace: vi.fn(), refresh: vi.fn() }))

vi.mock("@/lib/auth-client", () => ({
  authClient: { signIn: { email: signInEmail } },
}))
vi.mock("next/navigation", () => ({ useRouter: () => router }))

import { LoginForm } from "../components/form/login-form"

function fill(email: string, password: string) {
  fireEvent.change(screen.getByLabelText("Email"), { target: { value: email } })
  fireEvent.change(screen.getByLabelText("Mot de passe"), {
    target: { value: password },
  })
}

beforeEach(() => {
  signInEmail.mockReset()
  router.replace.mockReset()
  router.refresh.mockReset()
})

test("affiche les champs email, mot de passe et la case « se souvenir de moi »", () => {
  render(<LoginForm />)
  expect(screen.getByLabelText("Email")).toBeInTheDocument()
  expect(screen.getByLabelText("Mot de passe")).toHaveAttribute(
    "type",
    "password"
  )
  expect(
    screen.getByRole("checkbox", { name: "Se souvenir de moi" })
  ).not.toBeChecked()
})

test("bloque l'envoi et affiche les erreurs de champ", async () => {
  render(<LoginForm />)
  fireEvent.click(screen.getByRole("button", { name: "Se connecter" }))

  // Présence seulement : les messages apparaissent en fondu (`opacity: 0` au départ),
  // leur visibilité à l'écran est vérifiée dans `connexion.e2e.ts`.
  expect(await screen.findByText("Saisissez votre email.")).toBeInTheDocument()
  expect(screen.getByText("Saisissez votre mot de passe.")).toBeInTheDocument()
  expect(signInEmail).not.toHaveBeenCalled()
})

test("affiche ou masque le mot de passe", () => {
  render(<LoginForm />)
  fireEvent.click(
    screen.getByRole("button", { name: "Afficher le mot de passe" })
  )
  expect(screen.getByLabelText("Mot de passe")).toHaveAttribute("type", "text")
  fireEvent.click(
    screen.getByRole("button", { name: "Masquer le mot de passe" })
  )
  expect(screen.getByLabelText("Mot de passe")).toHaveAttribute(
    "type",
    "password"
  )
})

test("connecte avec « se souvenir de moi » coché puis redirige", async () => {
  signInEmail.mockResolvedValue({
    data: { user: { mustChangePassword: false } },
    error: null,
  })
  render(<LoginForm callbackUrl="/tableau-de-bord/comptes" />)

  fill("jean.dupont@dynasty8.us", "mot-de-passe-12345")
  fireEvent.click(screen.getByRole("checkbox", { name: "Se souvenir de moi" }))
  fireEvent.click(screen.getByRole("button", { name: "Se connecter" }))

  await waitFor(() =>
    expect(signInEmail).toHaveBeenCalledWith({
      email: "jean.dupont@dynasty8.us",
      password: "mot-de-passe-12345",
      rememberMe: true,
    })
  )
  await waitFor(() =>
    expect(router.replace).toHaveBeenCalledWith("/tableau-de-bord/comptes")
  )
})

test("affiche l'erreur serveur et vide le mot de passe", async () => {
  signInEmail.mockResolvedValue({
    data: null,
    error: { status: 401, code: "INVALID_EMAIL_OR_PASSWORD" },
  })
  render(<LoginForm />)

  fill("jean.dupont@dynasty8.us", "mauvais-mot-de-passe")
  fireEvent.click(screen.getByRole("button", { name: "Se connecter" }))

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Email ou mot de passe incorrect."
  )
  expect(screen.getByLabelText("Mot de passe")).toHaveValue("")
  expect(router.replace).not.toHaveBeenCalled()
})

test("force les minuscules dans le champ email et à l'envoi", async () => {
  signInEmail.mockResolvedValue({
    data: { user: { mustChangePassword: false } },
    error: null,
  })
  render(<LoginForm />)

  fireEvent.change(screen.getByLabelText("Email"), {
    target: { value: "Jean.DUPONT@Dynasty8.US" },
  })
  expect(screen.getByLabelText("Email")).toHaveValue("jean.dupont@dynasty8.us")

  fireEvent.change(screen.getByLabelText("Mot de passe"), {
    target: { value: "mot-de-passe-12345" },
  })
  fireEvent.click(screen.getByRole("button", { name: "Se connecter" }))

  await waitFor(() =>
    expect(signInEmail).toHaveBeenCalledWith(
      expect.objectContaining({ email: "jean.dupont@dynasty8.us" })
    )
  )
})
