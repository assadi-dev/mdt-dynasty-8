import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { beforeEach, expect, test, vi } from "vitest"

const createAdminAction = vi.hoisted(() => vi.fn())
const signInEmail = vi.hoisted(() => vi.fn())
const router = vi.hoisted(() => ({ replace: vi.fn(), refresh: vi.fn() }))

vi.mock("../services/create-admin-action", () => ({ createAdminAction }))
vi.mock("@/lib/auth-client", () => ({
  authClient: { signIn: { email: signInEmail } },
}))
vi.mock("next/navigation", () => ({ useRouter: () => router }))

import { CreateAdminForm } from "../components/form/create-admin-form"

function fill(values: {
  name?: string
  email?: string
  password?: string
  confirm?: string
}) {
  const set = (label: string, value?: string) => {
    if (value !== undefined)
      fireEvent.change(screen.getByLabelText(label), { target: { value } })
  }
  set("Nom complet", values.name)
  set("Email", values.email)
  set("Mot de passe", values.password)
  set("Confirmer le mot de passe", values.confirm)
}

const complete = {
  name: "Jean Dupont",
  email: "jean.dupont@dynasty8.us",
  password: "un-mot-de-passe-long",
  confirm: "un-mot-de-passe-long",
}

beforeEach(() => {
  createAdminAction.mockReset()
  signInEmail.mockReset()
  signInEmail.mockResolvedValue({ data: {}, error: null })
  router.replace.mockReset()
  router.refresh.mockReset()
})

test("affiche les quatre champs et le bouton de création", () => {
  render(<CreateAdminForm />)
  for (const label of [
    "Nom complet",
    "Email",
    "Mot de passe",
    "Confirmer le mot de passe",
  ]) {
    expect(screen.getByLabelText(label)).toBeInTheDocument()
  }
  expect(screen.getByLabelText("Mot de passe")).toHaveAttribute(
    "type",
    "password"
  )
  expect(
    screen.getAllByRole("button", { name: "Afficher le mot de passe" })
  ).toHaveLength(2)
  expect(
    screen.getByRole("button", { name: "Créer le compte Admin" })
  ).toBeInTheDocument()
})

test("bloque l'envoi d'un formulaire vide", async () => {
  render(<CreateAdminForm />)
  fireEvent.click(screen.getByRole("button", { name: "Créer le compte Admin" }))

  expect(
    await screen.findByText("Saisissez le nom de l'Admin.")
  ).toBeInTheDocument()
  expect(screen.getByText("Saisissez l'email de l'Admin.")).toBeInTheDocument()
  expect(createAdminAction).not.toHaveBeenCalled()
})

test("refuse des mots de passe qui ne correspondent pas", async () => {
  render(<CreateAdminForm />)
  fill({ ...complete, confirm: "autre-chose-de-long" })
  fireEvent.click(screen.getByRole("button", { name: "Créer le compte Admin" }))

  expect(
    await screen.findByText("Les mots de passe ne correspondent pas.")
  ).toBeInTheDocument()
  expect(createAdminAction).not.toHaveBeenCalled()
})

test("crée l'Admin sans envoyer la confirmation, le connecte, puis va au tableau de bord", async () => {
  createAdminAction.mockResolvedValue({ ok: true })
  render(<CreateAdminForm />)
  fill(complete)
  fireEvent.click(screen.getByRole("button", { name: "Créer le compte Admin" }))

  await waitFor(() =>
    expect(createAdminAction).toHaveBeenCalledWith({
      name: "Jean Dupont",
      email: "jean.dupont@dynasty8.us",
      password: "un-mot-de-passe-long",
    })
  )
  await waitFor(() =>
    expect(signInEmail).toHaveBeenCalledWith({
      email: "jean.dupont@dynasty8.us",
      password: "un-mot-de-passe-long",
    })
  )
  await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/dashboard"))
})

test("si la session ne s'ouvre pas, le compte existe : retour à la connexion", async () => {
  createAdminAction.mockResolvedValue({ ok: true })
  signInEmail.mockResolvedValue({ data: null, error: { status: 500 } })
  render(<CreateAdminForm />)
  fill(complete)
  fireEvent.click(screen.getByRole("button", { name: "Créer le compte Admin" }))

  await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/connexion"))
})

test("affiche le refus du serveur et vide les mots de passe", async () => {
  createAdminAction.mockResolvedValue({
    ok: false,
    message: "Un compte Admin existe déjà. Rendez-vous sur la connexion.",
  })
  render(<CreateAdminForm />)
  fill(complete)
  fireEvent.click(screen.getByRole("button", { name: "Créer le compte Admin" }))

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Un compte Admin existe déjà."
  )
  expect(screen.getByLabelText("Mot de passe")).toHaveValue("")
  expect(screen.getByLabelText("Confirmer le mot de passe")).toHaveValue("")
  // Nom et email sont conservés pour ne pas tout ressaisir.
  expect(screen.getByLabelText("Email")).toHaveValue("jean.dupont@dynasty8.us")
  expect(router.replace).not.toHaveBeenCalled()
})

test("une panne de la server action donne un message générique", async () => {
  createAdminAction.mockRejectedValue(new Error("500"))
  render(<CreateAdminForm />)
  fill(complete)
  fireEvent.click(screen.getByRole("button", { name: "Créer le compte Admin" }))

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Création impossible."
  )
  expect(router.replace).not.toHaveBeenCalled()
})
