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

const account = {
  email: "jean.dupont@dynasty8.us",
  password: "un-mot-de-passe-long",
  confirm: "un-mot-de-passe-long",
}

const employee = {
  firstName: "Jean",
  lastName: "Dupont",
  phone: "555-0142",
}

function set(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
}

function fillAccount(values: Partial<typeof account> = account) {
  if (values.email !== undefined) set("Email", values.email)
  if (values.password !== undefined) set("Mot de passe", values.password)
  if (values.confirm !== undefined)
    set("Confirmer le mot de passe", values.confirm)
}

// Le genre est obligatoire : il est choisi par défaut (`null` pour ne pas le choisir).
function fillEmployee(
  values: Partial<typeof employee> = employee,
  gender: "Homme" | "Femme" | null = "Homme"
) {
  if (values.firstName !== undefined) set("Prénom", values.firstName)
  if (values.lastName !== undefined) set("Nom", values.lastName)
  if (values.phone !== undefined) set("Téléphone", values.phone)
  if (gender) fireEvent.click(screen.getByRole("radio", { name: gender }))
}

const next = () =>
  fireEvent.click(screen.getByRole("button", { name: "Continuer" }))
const create = () =>
  fireEvent.click(screen.getByRole("button", { name: "Créer le compte Admin" }))

// Remplit l'étape 1 et passe à l'étape 2.
async function reachEmployeeStep() {
  fillAccount()
  next()
  await screen.findByLabelText("Prénom")
}

beforeEach(() => {
  createAdminAction.mockReset()
  signInEmail.mockReset()
  signInEmail.mockResolvedValue({ data: {}, error: null })
  router.replace.mockReset()
  router.refresh.mockReset()
})

// ─── Étape 1 : le compte ──────────────────────────────────────────────────────────────

test("l'étape 1 montre le compte seul : email, mots de passe, « Continuer »", () => {
  render(<CreateAdminForm />)

  for (const label of ["Email", "Mot de passe", "Confirmer le mot de passe"]) {
    expect(screen.getByLabelText(label)).toBeInTheDocument()
  }
  expect(screen.getByLabelText("Mot de passe")).toHaveAttribute(
    "type",
    "password"
  )
  expect(
    screen.getAllByRole("button", { name: "Afficher le mot de passe" })
  ).toHaveLength(2)
  expect(screen.getByRole("button", { name: "Continuer" })).toBeInTheDocument()

  // Rien de la fiche employé ni de l'envoi à ce stade.
  expect(screen.queryByLabelText("Prénom")).not.toBeInTheDocument()
  expect(
    screen.queryByRole("button", { name: "Créer le compte Admin" })
  ).not.toBeInTheDocument()
})

test("l'indicateur marque l'étape 1 sur 2 et l'annonce aux lecteurs d'écran", () => {
  render(<CreateAdminForm />)
  expect(screen.getByText("1. Compte").closest("li")).toHaveAttribute(
    "aria-current",
    "step"
  )
  expect(
    screen.getByText("2. Fiche employé").closest("li")
  ).not.toHaveAttribute("aria-current")
  expect(screen.getByText("Étape 1 sur 2 : Compte")).toBeInTheDocument()
})

test("la jauge de mot de passe suit la saisie, sans rien bloquer", () => {
  render(<CreateAdminForm />)
  expect(screen.getByRole("meter")).toHaveAttribute(
    "aria-valuetext",
    "Non renseigné"
  )
  set("Mot de passe", "aaaaaaaa")
  expect(screen.getByRole("meter")).toHaveAttribute("aria-valuetext", "Faible")
})

test("« Continuer » sur un compte vide affiche ses erreurs, reste à l'étape 1, sans erreur de fiche", async () => {
  render(<CreateAdminForm />)
  next()

  expect(
    await screen.findByText("Saisissez l'email de l'Admin.")
  ).toBeInTheDocument()
  expect(screen.getByText("8 caractères minimum.")).toBeInTheDocument()
  expect(screen.queryByLabelText("Prénom")).not.toBeInTheDocument()
  expect(screen.queryByText("Saisissez votre prénom.")).not.toBeInTheDocument()
  expect(createAdminAction).not.toHaveBeenCalled()
})

test("refuse des mots de passe qui ne correspondent pas, sans quitter l'étape 1", async () => {
  render(<CreateAdminForm />)
  fillAccount({ ...account, confirm: "autre-chose-de-long" })
  next()

  expect(
    await screen.findByText("Les mots de passe ne correspondent pas.")
  ).toBeInTheDocument()
  expect(screen.queryByLabelText("Prénom")).not.toBeInTheDocument()
})

test("corriger un champ en erreur efface son message tout de suite, sans recliquer", async () => {
  render(<CreateAdminForm />)
  fillAccount({ ...account, email: "jean.dupont" })
  next()
  expect(await screen.findByText("Adresse email invalide.")).toBeInTheDocument()

  set("Email", "jean@gmail.com")
  await waitFor(() =>
    expect(
      screen.queryByText("Adresse email invalide.")
    ).not.toBeInTheDocument()
  )
})

test("modifier le mot de passe revalide la confirmation : l'erreur « ne correspondent pas » part une fois alignés", async () => {
  render(<CreateAdminForm />)
  fillAccount({ ...account, confirm: "autre-chose-de-long" })
  next()
  expect(
    await screen.findByText("Les mots de passe ne correspondent pas.")
  ).toBeInTheDocument()

  set("Mot de passe", "autre-chose-de-long")
  await waitFor(() =>
    expect(
      screen.queryByText("Les mots de passe ne correspondent pas.")
    ).not.toBeInTheDocument()
  )
})

test("une erreur non touchée ne se crée pas à la frappe : un champ valide reste sans message", async () => {
  render(<CreateAdminForm />)
  set("Email", "jean")
  // Aucune erreur tant qu'on n'a pas cliqué sur « Continuer ».
  expect(screen.queryByText("Adresse email invalide.")).not.toBeInTheDocument()
})

test("la touche Entrée à l'étape 1 passe à l'étape 2 au lieu d'envoyer", async () => {
  render(<CreateAdminForm />)
  fillAccount()
  fireEvent.submit(screen.getByLabelText("Email").closest("form")!)

  expect(await screen.findByLabelText("Prénom")).toBeInTheDocument()
  expect(createAdminAction).not.toHaveBeenCalled()
})

// ─── Étape 2 : la fiche employé ───────────────────────────────────────────────────────

test("un compte valide ouvre l'étape 2 : fiche employé, focus sur le prénom", async () => {
  render(<CreateAdminForm />)
  await reachEmployeeStep()

  for (const label of [
    "Prénom",
    "Nom",
    "Téléphone",
    "Date de naissance (facultatif)",
    "IBAN (facultatif)",
  ]) {
    expect(screen.getByLabelText(label)).toBeInTheDocument()
  }
  // La date de naissance se choisit dans un sélecteur (bouton), pas dans un champ natif.
  expect(
    screen.getByRole("button", { name: "Date de naissance (facultatif)" })
  ).toHaveTextContent("Choisir une date")
  expect(screen.getByRole("radiogroup", { name: "Genre" })).toBeInTheDocument()
  expect(screen.getByRole("radio", { name: "Homme" })).toBeInTheDocument()
  expect(screen.getByRole("radio", { name: "Femme" })).toBeInTheDocument()
  expect(
    screen.getByRole("button", { name: "Créer le compte Admin" })
  ).toBeInTheDocument()
  expect(screen.getByRole("button", { name: "Retour" })).toBeInTheDocument()
  expect(screen.queryByLabelText("Email")).not.toBeInTheDocument()

  expect(screen.getByText("2. Fiche employé").closest("li")).toHaveAttribute(
    "aria-current",
    "step"
  )
  expect(screen.getByText("Étape 2 sur 2 : Fiche employé")).toBeInTheDocument()
  await waitFor(() => expect(screen.getByLabelText("Prénom")).toHaveFocus())
})

test("« Retour » revient à l'étape 1 avec tout ce qui avait été saisi", async () => {
  render(<CreateAdminForm />)
  await reachEmployeeStep()
  fillEmployee({ firstName: "Jean" })

  fireEvent.click(screen.getByRole("button", { name: "Retour" }))

  expect(await screen.findByLabelText("Email")).toHaveValue(account.email)
  expect(screen.getByLabelText("Mot de passe")).toHaveValue(account.password)
  expect(screen.getByLabelText("Confirmer le mot de passe")).toHaveValue(
    account.confirm
  )
  await waitFor(() => expect(screen.getByLabelText("Email")).toHaveFocus())

  // Et la fiche déjà commencée est retrouvée en repassant à l'étape 2.
  next()
  expect(await screen.findByLabelText("Prénom")).toHaveValue("Jean")
})

test("un envoi vide à l'étape 2 réclame prénom, nom, genre et téléphone, sans appeler le serveur", async () => {
  render(<CreateAdminForm />)
  await reachEmployeeStep()
  create()

  expect(await screen.findByText("Saisissez votre prénom.")).toBeInTheDocument()
  expect(screen.getByText("Saisissez votre nom.")).toBeInTheDocument()
  expect(
    screen.getByText("Saisissez votre numéro de téléphone.")
  ).toBeInTheDocument()
  expect(screen.getByText("Choisissez un genre.")).toBeInTheDocument()
  // Date de naissance et IBAN sont facultatifs : aucune erreur.
  expect(
    screen.queryByText(/Date de naissance invalide/)
  ).not.toBeInTheDocument()
  expect(screen.queryByText(/IBAN trop long/)).not.toBeInTheDocument()
  expect(createAdminAction).not.toHaveBeenCalled()
})

test("sans genre choisi, l'envoi est refusé même si le reste est rempli ; le choisir efface l'erreur", async () => {
  render(<CreateAdminForm />)
  await reachEmployeeStep()
  fillEmployee(employee, null)
  create()

  expect(await screen.findByText("Choisissez un genre.")).toBeInTheDocument()
  expect(screen.getByRole("radiogroup", { name: "Genre" })).toHaveAttribute(
    "aria-invalid",
    "true"
  )
  expect(createAdminAction).not.toHaveBeenCalled()

  fireEvent.click(screen.getByRole("radio", { name: "Femme" }))
  await waitFor(() =>
    expect(screen.queryByText("Choisissez un genre.")).not.toBeInTheDocument()
  )
})

test("refuse un téléphone invalide et un IBAN trop long", async () => {
  render(<CreateAdminForm />)
  await reachEmployeeStep()
  fillEmployee({ ...employee, phone: "abc" })
  set("IBAN (facultatif)", "A".repeat(35))
  create()

  expect(
    await screen.findByText("Numéro de téléphone invalide.")
  ).toBeInTheDocument()
  expect(
    screen.getByText("IBAN trop long (34 caractères au plus).")
  ).toBeInTheDocument()
  expect(createAdminAction).not.toHaveBeenCalled()
})

// ─── Envoi ────────────────────────────────────────────────────────────────────────────

test("crée l'Admin et sa fiche ensemble, sans la confirmation, le connecte, puis va au tableau de bord", async () => {
  createAdminAction.mockResolvedValue({ ok: true })
  render(<CreateAdminForm />)
  await reachEmployeeStep()
  fillEmployee(employee, "Femme")
  // Le sélecteur s'ouvre 30 ans en arrière, en janvier : on y choisit le 15.
  const year = new Date().getFullYear() - 30
  fireEvent.click(
    screen.getByRole("button", { name: "Date de naissance (facultatif)" })
  )
  fireEvent.click(
    await screen.findByRole("button", {
      name: new Date(year, 0, 15).toLocaleDateString("fr-FR", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }),
    })
  )
  set("IBAN (facultatif)", "  ASSADI ")
  create()

  await waitFor(() =>
    expect(createAdminAction).toHaveBeenCalledWith({
      email: "jean.dupont@dynasty8.us",
      password: "un-mot-de-passe-long",
      employee: {
        firstName: "Jean",
        lastName: "Dupont",
        gender: "female",
        birthDate: `${year}-01-15`,
        phone: "555-0142",
        iban: "ASSADI",
      },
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

test("date de naissance et IBAN laissés vides partent vides, le genre choisi part tel quel", async () => {
  createAdminAction.mockResolvedValue({ ok: true })
  render(<CreateAdminForm />)
  await reachEmployeeStep()
  fillEmployee()
  create()

  await waitFor(() => expect(createAdminAction).toHaveBeenCalledTimes(1))
  expect(createAdminAction.mock.calls[0][0].employee).toEqual({
    firstName: "Jean",
    lastName: "Dupont",
    gender: "male",
    birthDate: "",
    phone: "555-0142",
    iban: "",
  })
})

test("si la session ne s'ouvre pas, le compte existe : retour à la connexion", async () => {
  createAdminAction.mockResolvedValue({ ok: true })
  signInEmail.mockResolvedValue({ data: null, error: { status: 500 } })
  render(<CreateAdminForm />)
  await reachEmployeeStep()
  fillEmployee()
  create()

  await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/connexion"))
})

test("refus du serveur : alerte, saisie conservée, et un nouvel essai part sans tout ressaisir", async () => {
  createAdminAction.mockResolvedValueOnce({
    ok: false,
    message: "Un compte Admin existe déjà. Rendez-vous sur la connexion.",
  })
  render(<CreateAdminForm />)
  await reachEmployeeStep()
  fillEmployee()
  create()

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Un compte Admin existe déjà."
  )
  expect(router.replace).not.toHaveBeenCalled()
  // La fiche reste saisie, et on est toujours à l'étape 2.
  expect(screen.getByLabelText("Prénom")).toHaveValue("Jean")

  // Nouvel essai : les mots de passe de l'étape 1 sont gardés, l'envoi repart tel quel.
  createAdminAction.mockResolvedValueOnce({ ok: true })
  create()
  await waitFor(() => expect(createAdminAction).toHaveBeenCalledTimes(2))
  expect(createAdminAction.mock.calls[1][0]).toMatchObject({
    email: "jean.dupont@dynasty8.us",
    password: "un-mot-de-passe-long",
  })
  await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/dashboard"))
})

test("une panne de la server action donne un message générique", async () => {
  createAdminAction.mockRejectedValue(new Error("500"))
  render(<CreateAdminForm />)
  await reachEmployeeStep()
  fillEmployee()
  create()

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Création impossible."
  )
  expect(router.replace).not.toHaveBeenCalled()
})
