import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { EMPLOYEE } from "@/constants/employee"
import { ACCOUNT_EMAIL_DOMAIN } from "@/core/accounts"
import { BadRequest, Conflict } from "@/core/http/http-errors"
import { wait } from "@/lib/delay"
import type { Employee } from "@/features/employees/dto/schema"
import { toast } from "@/lib/toaster"

import { EmployeeForm } from "../components/form/employee-form"
import {
  checkEmployeeLoginApi,
  createEmployeeApi,
  fetchEmployeeGradesApi,
} from "../services/employees.api"

vi.mock("../services/employees.api", () => ({
  removeEmployeeApi: vi.fn(),
  removeEmployeesApi: vi.fn(),
  createEmployeeApi: vi.fn(),
  checkEmployeeLoginApi: vi.fn(),
  fetchEmployeeGradesApi: vi.fn(),
}))
// Le délai de 1,5 s avant la requête de « Vérifier » : simulé ici, pour que chaque test n'attende pas 1,5 s.
// Sa durée et son annulation sont testées avec le vrai délai (`use-check-employee-login.test.tsx`).
vi.mock("@/lib/delay", () => ({ wait: vi.fn() }))
vi.mock("@/lib/toaster", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

const createApi = vi.mocked(createEmployeeApi)
const checkApi = vi.mocked(checkEmployeeLoginApi)
const waitMock = vi.mocked(wait)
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
  type(EMPLOYEE.form.phone, "0101")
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
  waitMock.mockResolvedValue(true)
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

describe("EmployeeForm — « Vérifier » l'identifiant", () => {
  const { checkLogin } = EMPLOYEE.form
  const FREE = { email: "marc.dupont@dynasty8.us" }
  const verifyButton = () =>
    screen.getByRole("button", { name: /Vérifi|Disponible|Indisponible/ })
  // Un refus de l'API, tel que la route le renvoie.
  const TAKEN = "Cet email est déjà utilisé."

  // Une réponse qu'on fait attendre, pour regarder le bouton pendant la vérification.
  function deferred<T>() {
    let resolve!: (value: T) => void
    let reject!: (reason: unknown) => void
    const promise = new Promise<T>((res, rej) => {
      resolve = res
      reject = rej
    })
    return { promise, resolve, reject }
  }

  async function openAccountStep() {
    renderForm()
    await fillProfile()
    await goToAccount()
  }

  test("le bouton est sur l'étape du compte, pas sur la fiche", async () => {
    renderForm()
    await fillProfile()
    expect(screen.queryByText(checkLogin.idle)).not.toBeInTheDocument()

    await goToAccount()
    expect(verifyButton()).toHaveTextContent(checkLogin.idle)
    expect(verifyButton()).toHaveAttribute("data-status", "idle")
    // Rien n'est vérifié tant qu'on n'a pas cliqué.
    expect(checkApi).not.toHaveBeenCalled()
  })

  test("le bouton est sur la ligne du libellé « Email », collé à droite et centré ; le domaine reste dans le champ", async () => {
    await openAccountStep()

    const label = screen.getByText(EMPLOYEE.form.email, { selector: "label" })
    const row = label.parentElement as HTMLElement
    // La ligne du libellé : le libellé à gauche, le bouton à droite, centrés l'un par rapport à l'autre.
    expect(row).toHaveClass("flex", "items-center", "justify-between")
    expect(row.firstElementChild).toBe(label)
    expect(label.nextElementSibling).toBe(verifyButton())

    // Le domaine, lui, est dans le champ (à droite du texte saisi) : le bouton n'y est plus.
    const domain = screen.getByText(`@${ACCOUNT_EMAIL_DOMAIN}`)
    const fieldBox = field(EMPLOYEE.form.email).parentElement as HTMLElement
    expect(fieldBox).toContainElement(domain)
    expect(fieldBox).not.toContainElement(verifyButton())
    // La marge de droite du champ ne réserve plus que la place du domaine.
    expect(field(EMPLOYEE.form.email)).toHaveClass("pr-32")
    expect(field(EMPLOYEE.form.email)).not.toHaveClass("pr-56")
  })

  test("« Vérifier la validité de l'email » s'affiche en info-bulle au survol du bouton", async () => {
    await openAccountStep()
    const button = verifyButton()
    const mouse = { pointerType: "mouse" }
    fireEvent.pointerEnter(button, mouse)
    fireEvent.mouseEnter(button)
    fireEvent.pointerMove(button, mouse)
    fireEvent.mouseMove(button)

    expect(
      await screen.findByText(
        checkLogin.tooltip,
        { selector: '[data-slot="tooltip-content"]' },
        { timeout: 3000 }
      )
    ).toHaveTextContent("Vérifier la validité de l'email")
  })

  test("un clic envoie l'identifiant du champ : spinner pendant l'attente, puis « Disponible »", async () => {
    const pending = deferred<typeof FREE>()
    checkApi.mockReturnValue(pending.promise)
    await openAccountStep()

    fireEvent.click(verifyButton())

    await waitFor(() =>
      expect(verifyButton()).toHaveAttribute("data-status", "pending")
    )
    expect(checkApi).toHaveBeenCalledWith("marc.dupont")
    expect(verifyButton()).toHaveAttribute("aria-disabled", "true")
    expect(verifyButton()).toHaveTextContent(checkLogin.pending)
    expect(verifyButton().querySelector("svg.animate-spin")).not.toBeNull()

    pending.resolve(FREE)

    await waitFor(() =>
      expect(verifyButton()).toHaveAttribute("data-status", "success")
    )
    expect(verifyButton()).toHaveTextContent(checkLogin.success)
    expect(verifyButton()).not.toHaveAttribute("aria-disabled")
    expect(screen.getByRole("status")).toHaveTextContent(
      checkLogin.successMessage
    )
    // Libre : aucun message sous le champ.
    expect(screen.queryByText(TAKEN)).not.toBeInTheDocument()
  })

  test("pendant la vérification, un second clic n'envoie pas une seconde requête", async () => {
    const pending = deferred<typeof FREE>()
    checkApi.mockReturnValue(pending.promise)
    await openAccountStep()

    fireEvent.click(verifyButton())
    await waitFor(() =>
      expect(verifyButton()).toHaveAttribute("data-status", "pending")
    )
    fireEvent.click(verifyButton())
    fireEvent.click(verifyButton())
    pending.resolve(FREE)

    await waitFor(() =>
      expect(verifyButton()).toHaveAttribute("data-status", "success")
    )
    expect(checkApi).toHaveBeenCalledTimes(1)
  })

  test("la requête ne part qu'après 1,5 s : le spinner tourne pendant l'attente, le serveur n'est pas encore appelé", async () => {
    const delay = deferred<boolean>()
    waitMock.mockReturnValueOnce(delay.promise)
    checkApi.mockResolvedValue(FREE)
    await openAccountStep()

    fireEvent.click(verifyButton())

    await waitFor(() =>
      expect(verifyButton()).toHaveAttribute("data-status", "pending")
    )
    expect(waitMock).toHaveBeenCalledWith(1500, expect.any(AbortSignal))
    expect(verifyButton().querySelector("svg.animate-spin")).not.toBeNull()
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(checkApi).not.toHaveBeenCalled()

    delay.resolve(true)

    await waitFor(() => expect(checkApi).toHaveBeenCalledWith("marc.dupont"))
    await waitFor(() =>
      expect(verifyButton()).toHaveAttribute("data-status", "success")
    )
  })

  test("modifier l'identifiant pendant l'attente annule la vérification : la requête ne part jamais", async () => {
    const delay = deferred<boolean>()
    waitMock.mockReturnValueOnce(delay.promise)
    await openAccountStep()
    fireEvent.click(verifyButton())
    await waitFor(() =>
      expect(verifyButton()).toHaveAttribute("data-status", "pending")
    )
    const signal = waitMock.mock.calls[0][1] as AbortSignal
    expect(signal.aborted).toBe(false)

    type(EMPLOYEE.form.email, "autre.identifiant")

    expect(signal.aborted).toBe(true)
    await waitFor(() =>
      expect(verifyButton()).toHaveAttribute("data-status", "idle")
    )
    // Le délai (annulé) rend `false`, comme le vrai `wait` : rien n'est vérifié.
    delay.resolve(false)
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(checkApi).not.toHaveBeenCalled()
    expect(verifyButton()).toHaveAttribute("data-status", "idle")
  })

  test("changer le nom (l'identifiant pré-rempli suit) pendant l'attente annule aussi la vérification", async () => {
    const delay = deferred<boolean>()
    waitMock.mockReturnValueOnce(delay.promise)
    await openAccountStep()
    fireEvent.click(verifyButton())
    await waitFor(() =>
      expect(verifyButton()).toHaveAttribute("data-status", "pending")
    )
    const signal = waitMock.mock.calls[0][1] as AbortSignal

    await goBack()
    type(EMPLOYEE.form.firstName, "Marcel")

    expect(signal.aborted).toBe(true)
    delay.resolve(false)
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(checkApi).not.toHaveBeenCalled()
  })

  test("fermer la fenêtre pendant l'attente annule la vérification", async () => {
    const delay = deferred<boolean>()
    waitMock.mockReturnValueOnce(delay.promise)
    await openAccountStep()
    fireEvent.click(verifyButton())
    await waitFor(() =>
      expect(verifyButton()).toHaveAttribute("data-status", "pending")
    )
    const signal = waitMock.mock.calls[0][1] as AbortSignal

    cleanup()

    expect(signal.aborted).toBe(true)
    delay.resolve(false)
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(checkApi).not.toHaveBeenCalled()
  })

  test("après la requête, modifier l'identifiant n'a plus rien à annuler : le résultat retombe seulement au repos", async () => {
    checkApi.mockResolvedValue(FREE)
    await openAccountStep()
    fireEvent.click(verifyButton())
    await waitFor(() =>
      expect(verifyButton()).toHaveAttribute("data-status", "success")
    )

    type(EMPLOYEE.form.email, "marc.dupont2")

    await waitFor(() =>
      expect(verifyButton()).toHaveAttribute("data-status", "idle")
    )
    expect(checkApi).toHaveBeenCalledTimes(1)
  })

  test("c'est l'identifiant tel qu'il est écrit qui part, modifié à la main compris", async () => {
    checkApi.mockResolvedValue({ email: "m.dupont@dynasty8.us" })
    await openAccountStep()
    type(EMPLOYEE.form.email, "M.Dupont")

    fireEvent.click(verifyButton())

    await waitFor(() => expect(checkApi).toHaveBeenCalledWith("m.dupont"))
  })

  test("identifiant déjà pris : bouton « Indisponible » et le message de l'API sous le champ", async () => {
    checkApi.mockRejectedValue(new Conflict(TAKEN))
    await openAccountStep()

    fireEvent.click(verifyButton())

    await waitFor(() =>
      expect(verifyButton()).toHaveAttribute("data-status", "error")
    )
    expect(verifyButton()).toHaveTextContent(checkLogin.error)
    expect(await screen.findByText(TAKEN)).toBeInTheDocument()
    expect(field(EMPLOYEE.form.email)).toHaveAttribute("aria-invalid", "true")
    // Une indication : pas de toast, le résultat est dans le bouton et sous le champ.
    expect(toast.error).not.toHaveBeenCalled()
    expect(toast.success).not.toHaveBeenCalled()
  })

  test("identifiant invalide (400) : son message, écrit pour l'utilisateur", async () => {
    checkApi.mockRejectedValue(new BadRequest("Identifiant trop long."))
    await openAccountStep()

    fireEvent.click(verifyButton())

    expect(
      await screen.findByText("Identifiant trop long.")
    ).toBeInTheDocument()
    expect(verifyButton()).toHaveAttribute("data-status", "error")
  })

  test("une panne (aucun message de l'API) : « Indisponible » et un texte générique, sans détail technique", async () => {
    checkApi.mockRejectedValue(new Error("connect ECONNREFUSED 10.0.0.3:5432"))
    await openAccountStep()

    fireEvent.click(verifyButton())

    expect(await screen.findByText(checkLogin.failed)).toBeInTheDocument()
    expect(screen.queryByText(/ECONNREFUSED/)).not.toBeInTheDocument()
    expect(verifyButton()).toHaveAttribute("data-status", "error")
  })

  test("modifier l'identifiant remet le bouton au repos et efface le refus", async () => {
    checkApi.mockRejectedValue(new Conflict(TAKEN))
    await openAccountStep()
    fireEvent.click(verifyButton())
    expect(await screen.findByText(TAKEN)).toBeInTheDocument()

    type(EMPLOYEE.form.email, "marc.dupont2")

    await waitFor(() =>
      expect(verifyButton()).toHaveAttribute("data-status", "idle")
    )
    expect(verifyButton()).toHaveTextContent(checkLogin.idle)
    await waitFor(() =>
      expect(screen.queryByText(TAKEN)).not.toBeInTheDocument()
    )
    expect(field(EMPLOYEE.form.email)).not.toHaveAttribute(
      "aria-invalid",
      "true"
    )
  })

  test("un résultat « Disponible » ne vaut que pour l'identifiant vérifié : il retombe au repos si l'identifiant change", async () => {
    checkApi.mockResolvedValue(FREE)
    await openAccountStep()
    fireEvent.click(verifyButton())
    await waitFor(() =>
      expect(verifyButton()).toHaveAttribute("data-status", "success")
    )

    type(EMPLOYEE.form.email, "marc.dupont3")

    await waitFor(() =>
      expect(verifyButton()).toHaveAttribute("data-status", "idle")
    )
    expect(screen.getByRole("status")).toBeEmptyDOMElement()
  })

  test("changer le nom (l'identifiant pré-rempli suit) remet aussi le bouton au repos", async () => {
    checkApi.mockResolvedValue(FREE)
    await openAccountStep()
    fireEvent.click(verifyButton())
    await waitFor(() =>
      expect(verifyButton()).toHaveAttribute("data-status", "success")
    )

    await goBack()
    type(EMPLOYEE.form.firstName, "Marcel")
    await goToAccount()

    expect(field(EMPLOYEE.form.email)).toHaveValue("marcel.dupont")
    expect(verifyButton()).toHaveAttribute("data-status", "idle")
  })

  test("après un refus, on peut revérifier : le même bouton relance la vérification", async () => {
    checkApi.mockRejectedValueOnce(new Conflict(TAKEN))
    checkApi.mockResolvedValueOnce(FREE)
    await openAccountStep()

    fireEvent.click(verifyButton())
    await waitFor(() =>
      expect(verifyButton()).toHaveAttribute("data-status", "error")
    )
    fireEvent.click(verifyButton())

    await waitFor(() =>
      expect(verifyButton()).toHaveAttribute("data-status", "success")
    )
    expect(checkApi).toHaveBeenCalledTimes(2)
    // Le refus d'avant est effacé : le message ne reste pas sous un identifiant désormais libre.
    await waitFor(() =>
      expect(screen.queryByText(TAKEN)).not.toBeInTheDocument()
    )
  })

  test("une réponse qui arrive après un changement d'identifiant ne s'applique pas à lui", async () => {
    const pending = deferred<typeof FREE>()
    checkApi.mockReturnValue(pending.promise)
    await openAccountStep()
    fireEvent.click(verifyButton())
    await waitFor(() =>
      expect(verifyButton()).toHaveAttribute("data-status", "pending")
    )

    type(EMPLOYEE.form.email, "autre.identifiant")
    pending.resolve(FREE)
    await new Promise((resolve) => setTimeout(resolve, 20))

    // « Disponible » concernait marc.dupont, pas autre.identifiant.
    expect(verifyButton()).toHaveAttribute("data-status", "idle")
  })

  test("la vérification n'est qu'une indication : « Ajouter l'employé » reste possible, le serveur tranche", async () => {
    checkApi.mockRejectedValue(new Conflict(TAKEN))
    createApi.mockResolvedValue({ employee: created, temporaryPassword: null })
    const { onSuccess } = renderForm()
    await fillProfile()
    await goToAccount()
    fireEvent.click(verifyButton())
    await waitFor(() =>
      expect(verifyButton()).toHaveAttribute("data-status", "error")
    )

    fireEvent.click(button(EMPLOYEE.button.submitCreate))

    await waitFor(() => expect(createApi).toHaveBeenCalledTimes(1))
    await waitFor(() => expect(onSuccess).toHaveBeenCalled())
  })

  test("ne rien vérifier ne gêne pas la création", async () => {
    createApi.mockResolvedValue({ employee: created, temporaryPassword: null })
    const { onSuccess } = renderForm()
    await fillProfile()
    await goToAccount()

    fireEvent.click(button(EMPLOYEE.button.submitCreate))

    await waitFor(() => expect(onSuccess).toHaveBeenCalled())
    expect(checkApi).not.toHaveBeenCalled()
  })
})

describe("EmployeeForm — téléphone « 555-XXXX »", () => {
  async function submitWithPhone(phone: string) {
    createApi.mockResolvedValue({ employee: created, temporaryPassword: null })
    const { onSuccess } = renderForm()
    await fillProfile()
    type(EMPLOYEE.form.phone, phone)
    await goToAccount()
    fireEvent.click(button(EMPLOYEE.button.submitCreate))
    await waitFor(() => expect(onSuccess).toHaveBeenCalled())
    return createApi.mock.calls[0][0]
  }

  test("le préfixe « 555- » est affiché dans le champ, vide au départ, qui attend un numéro", () => {
    renderForm()
    expect(screen.getByText("555-")).toBeInTheDocument()
    expect(field(EMPLOYEE.form.phone)).toHaveValue("")
    expect(field(EMPLOYEE.form.phone)).toHaveAttribute("type", "tel")
    expect(field(EMPLOYEE.form.phone)).toHaveAttribute(
      "placeholder",
      EMPLOYEE.form.phonePlaceholder
    )
  })

  test("seuls les chiffres sont gardés, sans limite de longueur", () => {
    renderForm()
    type(EMPLOYEE.form.phone, "01a0-1")
    expect(field(EMPLOYEE.form.phone)).toHaveValue("0101")
    type(EMPLOYEE.form.phone, "12345678901234")
    expect(field(EMPLOYEE.form.phone)).toHaveValue("12345678901234")
  })

  test("un numéro entier collé perd son préfixe", () => {
    renderForm()
    type(EMPLOYEE.form.phone, "555-1728")
    expect(field(EMPLOYEE.form.phone)).toHaveValue("1728")
  })

  test("à l'envoi, le préfixe est posé : « 0101 » part en « 555-0101 »", async () => {
    expect((await submitWithPhone("0101")).phone).toBe("555-0101")
  })

  test("sans longueur imposée : trois chiffres ou cinq partent aussi, préfixés", async () => {
    expect((await submitWithPhone("172")).phone).toBe("555-172")
  })

  test("les zéros du début ne se perdent pas", async () => {
    expect((await submitWithPhone("0042")).phone).toBe("555-0042")
  })

  test("un numéro entier collé n'est pas préfixé deux fois", async () => {
    expect((await submitWithPhone("555-1728")).phone).toBe("555-1728")
  })

  test("sans numéro : l'erreur s'affiche et on reste sur la fiche", async () => {
    renderForm()
    await fillProfile()
    type(EMPLOYEE.form.phone, "")
    fireEvent.click(button(EMPLOYEE.button.next))
    expect(
      await screen.findByText("Saisissez le numéro de téléphone.")
    ).toBeInTheDocument()
    expect(queryField(EMPLOYEE.form.email)).not.toBeInTheDocument()
  })

  test("trop de chiffres pour l'API (le numéro entier dépasse 20 caractères) : un message sous le champ, pas une erreur serveur", async () => {
    renderForm()
    await fillProfile()
    type(EMPLOYEE.form.phone, "1".repeat(17))
    fireEvent.click(button(EMPLOYEE.button.next))
    expect(
      await screen.findByText("Numéro de téléphone trop long.")
    ).toBeInTheDocument()
    expect(createApi).not.toHaveBeenCalled()

    // 16 chiffres : « 555- » + 16 = 20 caractères, ce que l'API accepte.
    type(EMPLOYEE.form.phone, "1".repeat(16))
    await goToAccount()
  })
})
