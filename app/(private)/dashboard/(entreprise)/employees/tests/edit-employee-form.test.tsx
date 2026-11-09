import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { EMPLOYEE } from "@/constants/employee"
import { Conflict, Forbidden } from "@/core/http/http-errors"
import type { Employee } from "@/features/employees/dto/schema"
import { toast } from "@/lib/toaster"

import { EditEmployeeForm } from "../components/form/edit-employee-form"
import {
  changeEmployeeRoleApi,
  fetchEmployeeGradesApi,
  updateEmployeeApi,
} from "../services/employees.api"
import { EMPLOYEES } from "../services/employees.queries"

vi.mock("../services/employees.api", () => ({
  removeEmployeeApi: vi.fn(),
  removeEmployeesApi: vi.fn(),
  createEmployeeApi: vi.fn(),
  fetchEmployeeGradesApi: vi.fn(),
  updateEmployeeApi: vi.fn(),
  changeEmployeeRoleApi: vi.fn(),
}))
vi.mock("@/lib/toaster", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

const fetchGrades = vi.mocked(fetchEmployeeGradesApi)
const updateApi = vi.mocked(updateEmployeeApi)
const roleApi = vi.mocked(changeEmployeeRoleApi)

// Le grade actuel de l'employé (Manager) n'est pas `assignable` par l'utilisateur : il reste
// pourtant affiché.
const GRADES = [
  {
    id: "r1",
    name: "Patron",
    level: 2,
    kind: "default" as const,
    assignable: false,
  },
  {
    id: "r3",
    name: "Manager",
    level: 3,
    kind: "custom" as const,
    assignable: false,
  },
  {
    id: "r4",
    name: "Agent",
    level: 4,
    kind: "custom" as const,
    assignable: true,
  },
  {
    id: "r6",
    name: "Stagiaire",
    level: 6,
    kind: "custom" as const,
    assignable: true,
  },
]

const EMPLOYEE_ROW: Employee = {
  id: "e1",
  firstName: "Dominic",
  lastName: "Weston",
  gender: "male",
  birthDate: "",
  phone: "555-0101",
  iban: "ASSADI",
  sectors: ["Vinewood"],
  zoneIds: [],
  photoId: null,
  photoUrl: null,
  account: {
    id: "u1",
    email: "dominic.weston@dynasty8.us",
    suspended: false,
    role: { id: "r3", name: "Manager", level: 3, kind: "custom" },
  },
  createdAt: new Date("2026-10-01T10:00:00Z"),
  updatedAt: new Date("2026-10-02T10:00:00Z"),
}

// Le Select de Base UI réagit au pointeur, pas au seul `click`.
function press(element: HTMLElement) {
  fireEvent.pointerDown(element)
  fireEvent.mouseDown(element)
  fireEvent.pointerUp(element)
  fireEvent.mouseUp(element)
  fireEvent.click(element)
}

function renderForm({
  employee = EMPLOYEE_ROW,
  canChangeRole = true,
}: { employee?: Employee; canChangeRole?: boolean } = {}) {
  const onSuccess = vi.fn()
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const invalidate = vi.spyOn(queryClient, "invalidateQueries")
  render(
    <QueryClientProvider client={queryClient}>
      <EditEmployeeForm
        employee={employee}
        canChangeRole={canChangeRole}
        onSuccess={onSuccess}
      />
    </QueryClientProvider>
  )
  return { onSuccess, invalidate }
}

// Un libellé obligatoire est suivi d'un astérisque : on le cherche par son début.
const field = (label: string) => screen.getByLabelText(new RegExp(`^${label}`))
const type = (label: string, value: string) =>
  fireEvent.change(field(label), { target: { value } })
const grade = () => screen.getByRole("combobox", { name: /Grade/ })
const submit = () =>
  fireEvent.click(
    screen.getByRole("button", { name: EMPLOYEE.button.submitUpdate })
  )

// Les grades chargés : le champ est actif et affiche le grade actuel.
async function ready() {
  await waitFor(() => expect(grade()).not.toHaveAttribute("data-disabled"))
}

async function chooseGrade(label: string) {
  await ready()
  press(grade())
  press(await screen.findByRole("option", { name: label }))
}

beforeEach(() => {
  vi.resetAllMocks()
  fetchGrades.mockResolvedValue(GRADES)
})

describe("EditEmployeeForm — la fiche", () => {
  test("les champs de l'ajout, préremplis, sans secteurs ni compte de connexion", async () => {
    renderForm()
    await ready()
    expect(field(EMPLOYEE.form.lastName)).toHaveValue("Weston")
    expect(field(EMPLOYEE.form.firstName)).toHaveValue("Dominic")
    // Les quatre chiffres seulement : « 555- » est le préfixe verrouillé du champ.
    expect(field(EMPLOYEE.form.phone)).toHaveValue("0101")
    expect(field(EMPLOYEE.form.iban)).toHaveValue("ASSADI")
    expect(screen.queryByText(/Secteur/i)).not.toBeInTheDocument()
    expect(screen.queryByLabelText(EMPLOYEE.form.email)).not.toBeInTheDocument()
    expect(
      screen.queryByLabelText(new RegExp(`^${EMPLOYEE.form.password}`))
    ).not.toBeInTheDocument()
  })

  test("le genre est seul sur sa rangée, Homme ou Femme, celui de l'employé coché", async () => {
    renderForm()
    await ready()
    const radios = screen.getAllByRole("radio")
    expect(radios.map((radio) => radio.closest("label")?.textContent)).toEqual([
      EMPLOYEE.gender.male,
      EMPLOYEE.gender.female,
    ])
    expect(
      screen.getByRole("radio", { name: EMPLOYEE.gender.male })
    ).toBeChecked()
  })

  test("le grade actuel est affiché, même sans pouvoir le donner ; les autres choix sont les grades `assignable`", async () => {
    renderForm()
    await ready()
    expect(grade()).toHaveTextContent("Manager · Rang 03")
    expect(grade()).toHaveAttribute("aria-required", "true")
    press(grade())
    expect(
      (await screen.findAllByRole("option")).map((option) => option.textContent)
    ).toEqual(["Manager · Rang 03", "Agent · Rang 04", "Stagiaire · Rang 06"])
  })

  test("le rappel sur le grade et un seul bouton, sans « Annuler »", async () => {
    renderForm()
    await ready()
    expect(screen.getByText(EMPLOYEE.form.gradeNote)).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: /Annuler/ })
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: EMPLOYEE.button.submitUpdate })
    ).toHaveAttribute("type", "submit")
  })
})

describe("EditEmployeeForm — l'envoi", () => {
  test("rien n'a changé : la fenêtre se ferme, sans requête", async () => {
    const { onSuccess } = renderForm()
    await ready()
    submit()
    await waitFor(() => expect(onSuccess).toHaveBeenCalled())
    expect(updateApi).not.toHaveBeenCalled()
    expect(roleApi).not.toHaveBeenCalled()
    expect(toast.success).not.toHaveBeenCalled()
  })

  test("seuls les champs modifiés partent à la fiche ; le grade n'est pas renvoyé", async () => {
    updateApi.mockResolvedValue(EMPLOYEE_ROW)
    const { onSuccess, invalidate } = renderForm()
    await ready()
    type(EMPLOYEE.form.phone, "0000")
    type(EMPLOYEE.form.iban, "dupont")
    submit()

    await waitFor(() => expect(onSuccess).toHaveBeenCalled())
    // L'IBAN passe en majuscules à la saisie.
    expect(updateApi).toHaveBeenCalledWith("e1", {
      phone: "555-0000",
      iban: "DUPONT",
    })
    expect(roleApi).not.toHaveBeenCalled()
    expect(toast.success).toHaveBeenCalledWith({
      title: EMPLOYEE.success.update,
    })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: EMPLOYEES.collection })
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: EMPLOYEES.detail("e1"),
    })
  })

  test("le genre se change", async () => {
    updateApi.mockResolvedValue(EMPLOYEE_ROW)
    const { onSuccess } = renderForm()
    await ready()
    fireEvent.click(screen.getByRole("radio", { name: EMPLOYEE.gender.female }))
    submit()
    await waitFor(() => expect(onSuccess).toHaveBeenCalled())
    expect(updateApi).toHaveBeenCalledWith("e1", { gender: "female" })
  })

  test("le grade seul passe par sa route, sans toucher à la fiche", async () => {
    roleApi.mockResolvedValue(EMPLOYEE_ROW)
    const { onSuccess } = renderForm()
    await chooseGrade("Agent · Rang 04")
    submit()
    await waitFor(() => expect(onSuccess).toHaveBeenCalled())
    expect(roleApi).toHaveBeenCalledWith("e1", { roleId: "r4" })
    expect(updateApi).not.toHaveBeenCalled()
  })

  test("la fiche et le grade : la fiche d'abord, puis le grade, un seul toast", async () => {
    const calls: string[] = []
    updateApi.mockImplementation(async () => {
      calls.push("fiche")
      return EMPLOYEE_ROW
    })
    roleApi.mockImplementation(async () => {
      calls.push("grade")
      return EMPLOYEE_ROW
    })
    const { onSuccess } = renderForm()
    await chooseGrade("Stagiaire · Rang 06")
    type(EMPLOYEE.form.firstName, "Dom")
    submit()

    await waitFor(() => expect(onSuccess).toHaveBeenCalled())
    expect(calls).toEqual(["fiche", "grade"])
    expect(updateApi).toHaveBeenCalledWith("e1", { firstName: "Dom" })
    expect(roleApi).toHaveBeenCalledWith("e1", { roleId: "r6" })
    expect(toast.success).toHaveBeenCalledTimes(1)
  })

  test("un champ obligatoire vidé : erreur sous le champ, rien n'est envoyé", async () => {
    const { onSuccess } = renderForm()
    await ready()
    type(EMPLOYEE.form.lastName, "  ")
    submit()
    expect(await screen.findByText("Saisissez le nom.")).toBeInTheDocument()
    expect(updateApi).not.toHaveBeenCalled()
    expect(onSuccess).not.toHaveBeenCalled()
  })

  test("un refus de l'API : toast d'erreur, la fenêtre reste ouverte avec la saisie", async () => {
    updateApi.mockRejectedValue(
      new Forbidden("Vous ne gérez que les membres de rang inférieur.")
    )
    const { onSuccess } = renderForm()
    await ready()
    type(EMPLOYEE.form.phone, "0000")
    submit()

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: EMPLOYEE.error.update,
        description: "Vous ne gérez que les membres de rang inférieur.",
      })
    )
    expect(onSuccess).not.toHaveBeenCalled()
    expect(field(EMPLOYEE.form.phone)).toHaveValue("0000")
  })

  test("le grade refusé après la fiche : erreur, mais les listes se rechargent (la fiche est enregistrée)", async () => {
    updateApi.mockResolvedValue(EMPLOYEE_ROW)
    roleApi.mockRejectedValue(
      new Conflict("Vous ne pouvez pas changer votre propre grade.")
    )
    const { onSuccess, invalidate } = renderForm()
    await chooseGrade("Agent · Rang 04")
    type(EMPLOYEE.form.phone, "0000")
    submit()

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: EMPLOYEE.error.update,
        description: "Vous ne pouvez pas changer votre propre grade.",
      })
    )
    expect(updateApi).toHaveBeenCalledTimes(1)
    expect(onSuccess).not.toHaveBeenCalled()
    expect(invalidate).toHaveBeenCalledWith({ queryKey: EMPLOYEES.collection })
  })
})

describe("EditEmployeeForm — le grade verrouillé", () => {
  test("sans `account:assign-role`, le grade s'affiche mais ne se change pas", async () => {
    renderForm({ canChangeRole: false })
    await waitFor(() => expect(grade()).toHaveTextContent("Manager · Rang 03"))
    expect(grade()).toHaveAttribute("data-disabled")
  })

  test("une fiche sans compte n'a pas de grade : « Sans grade », champ verrouillé, la fiche s'enregistre", async () => {
    updateApi.mockResolvedValue(EMPLOYEE_ROW)
    const { onSuccess } = renderForm({
      employee: { ...EMPLOYEE_ROW, account: null },
    })
    expect(grade()).toHaveTextContent(EMPLOYEE.noGrade)
    expect(grade()).toHaveAttribute("data-disabled")
    // Facultatif sans compte : le champ n'est plus annoncé obligatoire.
    expect(grade()).not.toHaveAttribute("aria-required", "true")

    type(EMPLOYEE.form.phone, "0000")
    submit()
    await waitFor(() => expect(onSuccess).toHaveBeenCalled())
    expect(updateApi).toHaveBeenCalledWith("e1", { phone: "555-0000" })
    expect(roleApi).not.toHaveBeenCalled()
  })
})

describe("EditEmployeeForm — téléphone « 555-XXXX »", () => {
  const withPhone = (phone: string): Employee => ({
    ...EMPLOYEE_ROW,
    phone,
  })

  test("le préfixe « 555- » est affiché, le champ ne montre que ce qui le suit", async () => {
    renderForm()
    await ready()
    expect(screen.getByText("555-")).toBeInTheDocument()
    expect(field(EMPLOYEE.form.phone)).toHaveValue("0101")
  })

  test("un numéro plus long que quatre chiffres est prérempli en entier", async () => {
    renderForm({ employee: withPhone("555-12345") })
    await ready()
    expect(field(EMPLOYEE.form.phone)).toHaveValue("12345")
  })

  test("une écriture ancienne du même numéro (« 555 0101 ») est reconnue, et n'est pas renvoyée si on n'y touche pas", async () => {
    const { onSuccess } = renderForm({ employee: withPhone("555 0101") })
    await ready()
    expect(field(EMPLOYEE.form.phone)).toHaveValue("0101")
    type(EMPLOYEE.form.iban, "dupont")
    submit()
    await waitFor(() => expect(onSuccess).toHaveBeenCalled())
    expect(updateApi).toHaveBeenCalledWith("e1", { iban: "DUPONT" })
  })

  test("un numéro qui n'est pas au format 555-XXXX laisse le champ vide : la fiche demande un numéro valide", async () => {
    const { onSuccess } = renderForm({ employee: withPhone("06 12 34 56 78") })
    await ready()
    expect(field(EMPLOYEE.form.phone)).toHaveValue("")
    submit()
    expect(
      await screen.findByText("Saisissez le numéro de téléphone.")
    ).toBeInTheDocument()
    expect(onSuccess).not.toHaveBeenCalled()
    expect(updateApi).not.toHaveBeenCalled()
  })

  test("un numéro saisi à la place part préfixé, et lui seul", async () => {
    updateApi.mockResolvedValue(EMPLOYEE_ROW)
    const { onSuccess } = renderForm({ employee: withPhone("") })
    await ready()
    type(EMPLOYEE.form.phone, "7788")
    submit()
    await waitFor(() => expect(onSuccess).toHaveBeenCalled())
    expect(updateApi).toHaveBeenCalledWith("e1", { phone: "555-7788" })
  })

  test("sans limite à la saisie, seuls les chiffres sont gardés", async () => {
    renderForm()
    await ready()
    type(EMPLOYEE.form.phone, "55-5a1x2y3z4w5v6")
    expect(field(EMPLOYEE.form.phone)).toHaveValue("555123456")
  })
})
