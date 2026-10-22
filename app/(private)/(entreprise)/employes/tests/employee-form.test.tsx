import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { EMPLOYEE } from "@/constants/employee"
import { ACCOUNT_EMAIL_DOMAIN } from "@/core/accounts"
import { Conflict } from "@/core/http/http-errors"
import type { Employee } from "@/features/employees/dto/schema"
import { toast } from "@/lib/toaster"

import { EmployeeForm } from "../components/form/employee-form"
import {
  createEmployeeApi,
  fetchEmployeeGradesApi,
} from "../services/employees.api"

vi.mock("../services/employees.api", () => ({
  removeEmployeeApi: vi.fn(),
  removeEmployeesApi: vi.fn(),
  createEmployeeApi: vi.fn(),
  fetchEmployeeGradesApi: vi.fn(),
}))
vi.mock("@/lib/toaster", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

const createApi = vi.mocked(createEmployeeApi)
const fetchGrades = vi.mocked(fetchEmployeeGradesApi)

const GRADES = [
  {
    id: "r1",
    name: "Patron",
    level: 2,
    kind: "default" as const,
    assignable: false,
  },
  {
    id: "r6",
    name: "Stagiaire",
    level: 6,
    kind: "custom" as const,
    assignable: true,
  },
]

const created: Employee = {
  id: "e1",
  firstName: "Marc",
  lastName: "Dupont",
  gender: "male",
  birthDate: "",
  phone: "555-0101",
  iban: "",
  sectors: [],
  photoId: null,
  photoUrl: null,
  account: {
    id: "u1",
    email: "marc.dupont@dynasty8.us",
    suspended: false,
    role: { id: "r6", name: "Stagiaire", level: 6, kind: "custom" },
  },
  createdAt: new Date(),
  updatedAt: new Date(),
}

// Le Select de Base UI réagit au pointeur, pas au seul `click`.
function press(element: HTMLElement) {
  fireEvent.pointerDown(element)
  fireEvent.mouseDown(element)
  fireEvent.pointerUp(element)
  fireEvent.mouseUp(element)
  fireEvent.click(element)
}

function renderForm() {
  const onSuccess = vi.fn()
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  render(
    <QueryClientProvider client={queryClient}>
      <EmployeeForm onSuccess={onSuccess} />
    </QueryClientProvider>
  )
  return { onSuccess }
}

// Un libellé obligatoire est suivi d'un astérisque : on le cherche par son début.
const field = (label: string) => screen.getByLabelText(new RegExp(`^${label}`))
const queryField = (label: string) =>
  screen.queryByLabelText(new RegExp(`^${label}`))

const type = (label: string, value: string) =>
  fireEvent.change(field(label), { target: { value } })

const password = () => field(EMPLOYEE.form.password) as HTMLInputElement

const button = (name: string) => screen.getByRole("button", { name })

async function chooseGrade(label: string) {
  const trigger = screen.getByRole("combobox", { name: /Grade/ })
  await waitFor(() => expect(trigger).not.toHaveAttribute("data-disabled"))
  press(trigger)
  press(await screen.findByRole("option", { name: label }))
}

async function fillProfile({
  firstName = "Marc",
  lastName = "Dupont",
}: { firstName?: string; lastName?: string } = {}) {
  type(EMPLOYEE.form.lastName, lastName)
  type(EMPLOYEE.form.firstName, firstName)
  await chooseGrade("Stagiaire · Rang 06")
  fireEvent.click(screen.getByRole("radio", { name: EMPLOYEE.gender.male }))
  type(EMPLOYEE.form.phone, "555-0101")
}

// « Suivant », puis attendre la 2e étape (le compte de connexion).
async function goToAccount() {
  fireEvent.click(button(EMPLOYEE.button.next))
  await screen.findByLabelText(new RegExp(`^${EMPLOYEE.form.email}`))
}

async function goBack() {
  fireEvent.click(button(EMPLOYEE.button.back))
  await screen.findByLabelText(new RegExp(`^${EMPLOYEE.form.lastName}`))
}

const [PROFILE_STEP, ACCOUNT_STEP] = EMPLOYEE.form.steps.names

beforeEach(() => {
  vi.resetAllMocks()
  fetchGrades.mockResolvedValue(GRADES)
})

describe("EmployeeForm — étape 1, la fiche", () => {
  test("les champs de la fiche, sans secteurs ; genre : Homme ou Femme", () => {
    renderForm()
    for (const label of [
      EMPLOYEE.form.lastName,
      EMPLOYEE.form.firstName,
      EMPLOYEE.form.phone,
      EMPLOYEE.form.iban,
    ]) {
      expect(field(label)).toBeInTheDocument()
    }
    expect(screen.queryByText(/Secteur/i)).not.toBeInTheDocument()
    expect(
      screen
        .getAllByRole("radio")
        .map((radio) => radio.closest("label")?.textContent)
    ).toEqual([EMPLOYEE.gender.male, EMPLOYEE.gender.female])
    // Le compte vient à la 2e étape.
    expect(queryField(EMPLOYEE.form.email)).not.toBeInTheDocument()
  })

  test("pas d'« Annuler » : seulement « Suivant » (la croix de la fenêtre la ferme)", () => {
    renderForm()
    expect(
      screen.queryByRole("button", { name: /Annuler/ })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: EMPLOYEE.button.back })
    ).not.toBeInTheDocument()
    expect(button(EMPLOYEE.button.next)).toBeInTheDocument()
  })

  test("des pastilles sans libellé visible, l'étape en cours annoncée", () => {
    renderForm()
    const steps = screen.getByRole("navigation", {
      name: EMPLOYEE.form.steps.label,
    })
    // Seuls les numéros s'affichent ; le nom des étapes est réservé aux lecteurs d'écran.
    for (const name of EMPLOYEE.form.steps.names) {
      expect(screen.getByText(name)).toHaveClass("sr-only")
    }
    expect(steps).toHaveTextContent("1")
    expect(button(PROFILE_STEP)).toHaveAttribute("aria-current", "step")
  })

  test("le grade ne propose que les grades `assignable`, avec leur rang", async () => {
    renderForm()
    const trigger = screen.getByRole("combobox", { name: /Grade/ })
    await waitFor(() => expect(trigger).not.toHaveAttribute("data-disabled"))
    press(trigger)
    expect(
      (await screen.findAllByRole("option")).map((option) => option.textContent)
    ).toEqual(["Stagiaire · Rang 06"])
  })

  test("« Suivant » valide la fiche : erreurs sous les champs, on reste à l'étape 1", async () => {
    renderForm()
    fireEvent.click(button(EMPLOYEE.button.next))
    expect(await screen.findByText("Saisissez le nom.")).toBeInTheDocument()
    expect(screen.getByText("Choisissez un grade.")).toBeInTheDocument()
    expect(screen.getByText("Choisissez un genre.")).toBeInTheDocument()
    expect(queryField(EMPLOYEE.form.email)).not.toBeInTheDocument()
    expect(createApi).not.toHaveBeenCalled()
  })
})

describe("EmployeeForm — étape 2, le compte de connexion", () => {
  test("email et mot de passe, sans en-tête ; l'étape 1 est cochée", async () => {
    renderForm()
    await fillProfile()
    await goToAccount()
    expect(field(EMPLOYEE.form.email)).toBeInTheDocument()
    expect(field(EMPLOYEE.form.password)).toBeInTheDocument()
    expect(queryField(EMPLOYEE.form.lastName)).not.toBeInTheDocument()
    // Pas d'en-tête « Compte de connexion » visible (seulement le nom de la pastille, masqué).
    expect(screen.getByText(ACCOUNT_STEP)).toHaveClass("sr-only")
    expect(button(ACCOUNT_STEP)).toHaveAttribute("aria-current", "step")
    expect(button(PROFILE_STEP)).toBeEnabled()
  })

  test("le domaine est verrouillé : affiché à côté du champ, qui ne garde que l'identifiant", async () => {
    renderForm()
    await fillProfile()
    await goToAccount()
    expect(screen.getByText(`@${ACCOUNT_EMAIL_DOMAIN}`)).toBeInTheDocument()
    // Un email collé en entier perd son domaine ; mis en minuscules à la saisie.
    type(EMPLOYEE.form.email, "M.Dupont@Exemple.fr")
    expect(field(EMPLOYEE.form.email)).toHaveValue("m.dupont")
  })

  test("l'identifiant est pré-rempli `prenom.nom`, jusqu'à ce qu'on le modifie", async () => {
    renderForm()
    await fillProfile({ firstName: "Jean Marc", lastName: "Le Gall" })
    await goToAccount()
    expect(field(EMPLOYEE.form.email)).toHaveValue("jean-marc.le-gall")

    type(EMPLOYEE.form.email, "JM.Legall")
    expect(field(EMPLOYEE.form.email)).toHaveValue("jm.legall")

    // Retour à la fiche (la saisie reste), changement de nom : l'identifiant modifié ne bouge plus.
    await goBack()
    expect(field(EMPLOYEE.form.lastName)).toHaveValue("Le Gall")
    type(EMPLOYEE.form.lastName, "Dupont")
    await goToAccount()
    expect(field(EMPLOYEE.form.email)).toHaveValue("jm.legall")
  })

  test("arriver à l'étape 2 n'envoie rien : seul « Ajouter l'employé » envoie", async () => {
    createApi.mockResolvedValue({ employee: created, temporaryPassword: null })
    const { onSuccess } = renderForm()
    await fillProfile()
    const nextButton = button(EMPLOYEE.button.next)
    await goToAccount()

    // « Suivant » n'est pas devenu « Ajouter l'employé » : c'est un autre élément, et aucun
    // bouton n'est `submit` (le clic sur « Suivant » ne peut pas finir en envoi).
    expect(nextButton).not.toBeInTheDocument()
    expect(button(EMPLOYEE.button.submitCreate)).toHaveAttribute(
      "type",
      "button"
    )
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(createApi).not.toHaveBeenCalled()
    expect(onSuccess).not.toHaveBeenCalled()
  })

  test("Entrée à l'étape 1 passe à l'étape 2 sans envoyer", async () => {
    renderForm()
    await fillProfile()
    fireEvent.submit(field(EMPLOYEE.form.phone).closest("form")!)
    await screen.findByLabelText(new RegExp(`^${EMPLOYEE.form.email}`))
    expect(createApi).not.toHaveBeenCalled()
  })

  test("la pastille de l'étape 1 y ramène", async () => {
    renderForm()
    await fillProfile()
    await goToAccount()
    fireEvent.click(button(PROFILE_STEP))
    expect(
      await screen.findByLabelText(new RegExp(`^${EMPLOYEE.form.lastName}`))
    ).toHaveValue("Dupont")
  })

  test("le mot de passe est généré, en lecture seule, se régénère et se copie", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.assign(navigator, { clipboard: { writeText } })
    renderForm()
    await fillProfile()
    await goToAccount()

    const first = password().value
    expect(first).toHaveLength(12)
    expect(password()).toHaveAttribute("readonly")
    expect(screen.getByText(EMPLOYEE.form.passwordHint)).toBeInTheDocument()

    fireEvent.click(button(EMPLOYEE.form.regeneratePassword))
    expect(password().value).toHaveLength(12)
    expect(password().value).not.toBe(first)

    fireEvent.click(button(EMPLOYEE.form.copyPassword))
    await waitFor(() =>
      expect(writeText).toHaveBeenCalledWith(password().value)
    )
    expect(toast.success).toHaveBeenCalledWith({
      title: EMPLOYEE.success.copyPassword,
    })
  })

  test("envoie la fiche et le compte, puis appelle `onSuccess`", async () => {
    createApi.mockResolvedValue({ employee: created, temporaryPassword: null })
    const { onSuccess } = renderForm()
    await fillProfile()
    type(EMPLOYEE.form.iban, "dupont")
    await goToAccount()
    const generated = password().value

    fireEvent.click(button(EMPLOYEE.button.submitCreate))

    await waitFor(() => expect(onSuccess).toHaveBeenCalled())
    expect(createApi.mock.calls[0][0]).toEqual({
      lastName: "Dupont",
      firstName: "Marc",
      roleId: "r6",
      gender: "male",
      phone: "555-0101",
      iban: "DUPONT",
      login: "marc.dupont",
      password: generated,
      birthDate: "",
      sectors: [],
    })
    expect(toast.success).toHaveBeenCalledWith({
      title: EMPLOYEE.success.create,
      description: `${EMPLOYEE.form.email} : marc.dupont@dynasty8.us`,
    })
  })

  test("un identifiant modifié est envoyé tel quel (le service y ajoute le domaine)", async () => {
    createApi.mockResolvedValue({ employee: created, temporaryPassword: null })
    const { onSuccess } = renderForm()
    await fillProfile()
    await goToAccount()
    type(EMPLOYEE.form.email, "m.dupont")
    fireEvent.click(button(EMPLOYEE.button.submitCreate))
    await waitFor(() => expect(onSuccess).toHaveBeenCalled())
    expect(createApi.mock.calls[0][0]).toMatchObject({ login: "m.dupont" })
  })

  test("un identifiant invalide bloque l'envoi", async () => {
    renderForm()
    await fillProfile()
    await goToAccount()
    type(EMPLOYEE.form.email, "marc dupont")
    fireEvent.click(button(EMPLOYEE.button.submitCreate))
    expect(
      await screen.findByText(
        "Identifiant invalide : lettres, chiffres, points et tirets seulement."
      )
    ).toBeInTheDocument()
    expect(createApi).not.toHaveBeenCalled()
  })

  test("email déjà pris : toast d'erreur, on reste sur l'étape du compte", async () => {
    createApi.mockRejectedValue(new Conflict("Cet email est déjà utilisé."))
    const { onSuccess } = renderForm()
    await fillProfile()
    await goToAccount()
    fireEvent.click(button(EMPLOYEE.button.submitCreate))
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: EMPLOYEE.error.create,
        description: "Cet email est déjà utilisé.",
      })
    )
    expect(onSuccess).not.toHaveBeenCalled()
    expect(field(EMPLOYEE.form.email)).toBeInTheDocument()
  })
})
