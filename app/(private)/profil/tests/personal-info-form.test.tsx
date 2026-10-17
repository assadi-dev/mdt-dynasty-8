import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { beforeEach, expect, test, vi } from "vitest"

import type { EmployeeProfile } from "@/features/employees/dto/schema"

const submitPersonalInfo = vi.hoisted(() => vi.fn())
const router = vi.hoisted(() => ({ refresh: vi.fn() }))
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }))

vi.mock("../services/submit", () => ({ submitPersonalInfo }))
vi.mock("next/navigation", () => ({ useRouter: () => router }))
vi.mock("@/lib/toaster", () => ({ toast }))

import { PersonalInfoForm } from "../components/form/personal-info-form"

const profile: EmployeeProfile = {
  firstName: "Weston",
  lastName: "Dominic",
  birthDate: "1994-04-12",
  phone: "555-0142",
  grade: "Patron",
  iban: "FR7630006000011234567890189",
  gender: "male",
  sectors: ["Del Perro", "Vinewood"],
  updatedAt: new Date(2026, 8, 28),
}

const save = () => screen.getByRole("button", { name: "Enregistrer" })
const cancel = () => screen.getByRole("button", { name: "Annuler" })

function renderForm() {
  return render(
    <PersonalInfoForm profile={profile} updatedAtLabel="28 sept. 2026" />
  )
}

const birthDateButton = () =>
  screen.getByRole("button", { name: "Date de naissance (facultatif)" })

function type(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
}

beforeEach(() => {
  vi.resetAllMocks()
})

test("préremplit la fiche ; grade, IBAN et secteurs sont verrouillés", () => {
  renderForm()
  expect(screen.getByLabelText("Prénom")).toHaveValue("Weston")
  expect(screen.getByLabelText("Nom")).toHaveValue("Dominic")
  expect(
    screen.getByRole("button", { name: "Date de naissance (facultatif)" })
  ).toHaveTextContent("12 avril 1994")
  expect(screen.getByLabelText("Téléphone")).toHaveValue("555-0142")

  for (const [label, value] of [
    ["Grade", "Patron"],
    ["IBAN", "FR7630006000011234567890189"],
    ["Secteurs", "Del Perro, Vinewood"],
  ]) {
    const field = screen.getByLabelText(label)
    expect(field).toHaveValue(value)
    expect(field).toHaveAttribute("readonly")
  }
  expect(
    screen.getByText("Modifiable uniquement par un administrateur.")
  ).toBeInTheDocument()
  expect(
    screen.getByText("Dernière modification le 28 sept. 2026")
  ).toBeInTheDocument()
})

test("sans IBAN, le champ IBAN affiche « Non renseigné »", () => {
  render(
    <PersonalInfoForm
      profile={{ ...profile, iban: "" }}
      updatedAtLabel="28 sept. 2026"
    />
  )
  expect(screen.getByLabelText("IBAN")).toHaveValue("Non renseigné")
})

test("sans secteur, le champ Secteurs affiche « Aucun »", () => {
  render(
    <PersonalInfoForm
      profile={{ ...profile, sectors: [] }}
      updatedAtLabel="28 sept. 2026"
    />
  )
  expect(screen.getByLabelText("Secteurs")).toHaveValue("Aucun")
})

test("sans rôle, le grade affiche « Sans rôle »", () => {
  render(
    <PersonalInfoForm
      profile={{ ...profile, grade: "" }}
      updatedAtLabel="28 sept. 2026"
    />
  )
  expect(screen.getByLabelText("Grade")).toHaveValue("Sans rôle")
})

test("Enregistrer et Annuler restent grisés tant que rien ne change", () => {
  renderForm()
  expect(save()).toBeDisabled()
  expect(cancel()).toBeDisabled()
  type("Prénom", "Wes")
  expect(save()).toBeEnabled()
  expect(cancel()).toBeEnabled()
})

test("Annuler revient aux valeurs enregistrées", async () => {
  renderForm()
  type("Prénom", "Wes")
  fireEvent.click(cancel())
  await waitFor(() =>
    expect(screen.getByLabelText("Prénom")).toHaveValue("Weston")
  )
  expect(save()).toBeDisabled()
})

test("refuse un prénom vide et un téléphone invalide", async () => {
  renderForm()
  type("Prénom", "  ")
  type("Téléphone", "abc")
  fireEvent.click(save())
  expect(await screen.findByText("Saisissez votre prénom.")).toBeInTheDocument()
  expect(screen.getByText("Numéro de téléphone invalide.")).toBeInTheDocument()
  expect(submitPersonalInfo).not.toHaveBeenCalled()
})

test("choisir une autre date de naissance l'envoie en AAAA-MM-JJ", async () => {
  submitPersonalInfo.mockResolvedValue({ ok: true })
  renderForm()
  fireEvent.click(birthDateButton())
  // Le sélecteur s'ouvre sur avril 1994 (la date actuelle de la fiche).
  fireEvent.click(
    await screen.findByRole("button", { name: "vendredi 15 avril 1994" })
  )
  expect(birthDateButton()).toHaveTextContent("15 avril 1994")
  expect(save()).toBeEnabled()
  fireEvent.click(save())

  await waitFor(() => expect(submitPersonalInfo).toHaveBeenCalledTimes(1))
  expect(submitPersonalInfo.mock.calls[0][0]).toMatchObject({
    birthDate: "1994-04-15",
  })
})

test("réussite : valeurs nettoyées envoyées, notification, page relue, bouton regrisé", async () => {
  submitPersonalInfo.mockResolvedValue({ ok: true })
  renderForm()
  type("Prénom", "  Wes ")
  // La date de naissance est facultative : « Effacer la date » la vide.
  fireEvent.click(birthDateButton())
  fireEvent.click(
    await screen.findByRole("button", { name: "Effacer la date" })
  )
  fireEvent.click(save())

  await waitFor(() => expect(router.refresh).toHaveBeenCalled())
  expect(submitPersonalInfo).toHaveBeenCalledWith({
    firstName: "Wes",
    lastName: "Dominic",
    birthDate: "",
    phone: "555-0142",
  })
  expect(toast.success).toHaveBeenCalledWith(
    expect.objectContaining({ title: "Informations enregistrées" })
  )
  await waitFor(() => expect(save()).toBeDisabled())
})

test("refus du serveur : alerte, saisie conservée", async () => {
  submitPersonalInfo.mockResolvedValue({
    ok: false,
    message: "Votre session a expiré. Reconnectez-vous.",
  })
  renderForm()
  type("Prénom", "Wes")
  fireEvent.click(save())

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Votre session a expiré. Reconnectez-vous."
  )
  expect(screen.getByLabelText("Prénom")).toHaveValue("Wes")
  expect(save()).toBeEnabled()
  expect(router.refresh).not.toHaveBeenCalled()
})
