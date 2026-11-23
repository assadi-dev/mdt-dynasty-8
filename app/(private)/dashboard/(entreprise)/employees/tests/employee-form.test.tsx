import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { EMPLOYEE } from "@/constants/employee"
import { ACCOUNT_EMAIL_DOMAIN } from "@/core/accounts"
import { Conflict, Forbidden } from "@/core/http/http-errors"
import { useShakeOnError } from "@/hooks/use-shake-on-error"
import type { Employee } from "@/features/employees/dto/schema"
import { toast } from "@/lib/toaster"

import { EmployeeForm } from "../components/form/employee-form"
import {
  checkEmployeeLoginApi,
  createEmployeeApi,
  fetchEmployeeGradesApi,
} from "../services/employees.api"
import { fetchZoneCollectionApi } from "../services/zones.api"

vi.mock("../services/zones.api", () => ({ fetchZoneCollectionApi: vi.fn() }))
vi.mock("../services/employees.api", () => ({
  removeEmployeeApi: vi.fn(),
  removeEmployeesApi: vi.fn(),
  createEmployeeApi: vi.fn(),
  checkEmployeeLoginApi: vi.fn(),
  fetchEmployeeGradesApi: vi.fn(),
}))
// La vraie secousse, espionnée : on vérifie quel message le formulaire lui donne, et quand il repasse par `null`.
vi.mock("@/hooks/use-shake-on-error", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/hooks/use-shake-on-error")>()
  return { ...actual, useShakeOnError: vi.fn(actual.useShakeOnError) }
})
vi.mock("@/lib/toaster", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

const createApi = vi.mocked(createEmployeeApi)
const checkApi = vi.mocked(checkEmployeeLoginApi)
const shakeSpy = vi.mocked(useShakeOnError)
const fetchGrades = vi.mocked(fetchEmployeeGradesApi)
const fetchZones = vi.mocked(fetchZoneCollectionApi)

const ZONES = [
  {
    id: "zone-nord",
    name: "Nord",
    description: null,
    createdAt: new Date("2026-11-09T10:00:00Z"),
    updatedAt: new Date("2026-11-09T10:00:00Z"),
  },
  {
    id: "zone-sud",
    name: "Sud",
    description: "Le sud de Los Santos",
    createdAt: new Date("2026-11-09T10:00:00Z"),
    updatedAt: new Date("2026-11-09T10:00:00Z"),
  },
]

const zonePage = (items = ZONES) => ({
  items,
  total: items.length,
  page: 1,
  pageSize: 100,
  pageCount: 1,
})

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
  zones: [],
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
    // `retryDelay: 0` : la liste des zones a sa propre règle de réessai (`useFetchZoneCollection`), sans pause ici.
    defaultOptions: {
      queries: { retry: false, retryDelay: 0 },
      mutations: { retry: false },
    },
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
  fetchGrades.mockResolvedValue(GRADES)
  fetchZones.mockResolvedValue(zonePage())
})

const zonesField = () => screen.findByRole("combobox", { name: /^Affectation/ })

// Choisit des zones dans le champ « Affectation » : on ouvre la liste, on clique chaque ligne, puis Échap la
// referme (ouverte, elle masque le reste du formulaire, les boutons compris).
async function chooseZones(...names: string[]) {
  const input = await zonesField()
  press(input)
  for (const name of names) {
    press(await screen.findByRole("option", { name: new RegExp(name) }))
  }
  fireEvent.keyDown(input, { key: "Escape" })
  await waitFor(() =>
    expect(screen.queryByRole("option")).not.toBeInTheDocument()
  )
}

// L'affectation est dans la dernière étape : on remplit la fiche, puis on passe au compte.
async function goToLastStep() {
  await fillProfile()
  await goToAccount()
}

describe("EmployeeForm — l'affectation (zones), dernière étape", () => {
  test("n'est pas dans l'étape de la fiche : elle vient après le mot de passe, dans l'étape du compte", async () => {
    renderForm()
    // Étape 1 : ni le champ, ni un message de zones.
    expect(field(EMPLOYEE.form.lastName)).toBeInTheDocument()
    expect(queryField("Affectation")).not.toBeInTheDocument()
    expect(
      screen.queryByText(EMPLOYEE.form.zones.empty)
    ).not.toBeInTheDocument()

    await goToLastStep()
    const input = await zonesField()
    // Dans l'ordre de la page : email, mot de passe, puis l'affectation.
    expect(
      password().compareDocumentPosition(input) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()
    expect(
      screen.getByRole("button", { name: EMPLOYEE.button.submitCreate })
    ).toBeInTheDocument()
  })

  test("liste les zones par ordre alphabétique, en une page, dans un champ facultatif", async () => {
    renderForm()
    await goToLastStep()

    const input = await zonesField()
    expect(input).toHaveAttribute(
      "placeholder",
      EMPLOYEE.form.zones.placeholder
    )
    expect(screen.getByText(EMPLOYEE.form.zones.optional)).toBeInTheDocument()
    // Une seule lecture, faite à l'ouverture de la fenêtre (pas à l'arrivée à l'étape).
    expect(fetchZones).toHaveBeenCalledTimes(1)
    expect(fetchZones.mock.calls[0][0]).toEqual({
      orderBy: "name",
      orderDirection: "asc",
      pageSize: 100,
    })

    press(input)
    const options = await screen.findAllByRole("option")
    expect(options.map((option) => option.textContent)).toEqual([
      expect.stringContaining("Nord"),
      expect.stringContaining("Sud"),
    ])
    // Rien n'est choisi à l'ouverture.
    expect(
      screen.queryByRole("button", { name: /^Retirer / })
    ).not.toBeInTheDocument()
  })

  test("les zones choisies partent avec la fiche et le compte, dans l'ordre du choix", async () => {
    createApi.mockResolvedValue({ employee: created, temporaryPassword: null })
    const { onSuccess } = renderForm()
    await goToLastStep()
    await chooseZones("Sud", "Nord")

    // Les jetons, dans l'ordre où on les a choisis.
    expect(
      screen
        .getAllByRole("button", { name: /^Retirer / })
        .map((chip) => chip.getAttribute("aria-label"))
    ).toEqual([
      EMPLOYEE.form.zones.remove("Sud"),
      EMPLOYEE.form.zones.remove("Nord"),
    ])

    fireEvent.click(button(EMPLOYEE.button.submitCreate))

    await waitFor(() => expect(onSuccess).toHaveBeenCalled())
    expect(createApi.mock.calls[0][0]).toMatchObject({
      firstName: "Marc",
      login: "marc.dupont",
      zoneIds: ["zone-sud", "zone-nord"],
    })
  })

  test("la croix d'un jeton retire la zone ; sans zone choisie, `zoneIds` part vide", async () => {
    createApi.mockResolvedValue({ employee: created, temporaryPassword: null })
    renderForm()
    await goToLastStep()
    await chooseZones("Nord", "Sud")
    fireEvent.click(
      screen.getByRole("button", { name: EMPLOYEE.form.zones.remove("Nord") })
    )
    fireEvent.click(
      screen.getByRole("button", { name: EMPLOYEE.form.zones.remove("Sud") })
    )

    fireEvent.click(button(EMPLOYEE.button.submitCreate))

    await waitFor(() => expect(createApi).toHaveBeenCalled())
    expect(createApi.mock.calls[0][0]).toMatchObject({ zoneIds: [] })
  })

  test("les zones choisies sont gardées en revenant à la fiche, puis en repartant au compte", async () => {
    renderForm()
    await goToLastStep()
    await chooseZones("Nord")
    await goBack()
    await goToAccount()

    expect(
      await screen.findByRole("button", {
        name: EMPLOYEE.form.zones.remove("Nord"),
      })
    ).toBeInTheDocument()
  })

  test("sans `zone:read` (403) : le champ n'est pas proposé, sans erreur ni nouvelle tentative, et le formulaire fonctionne", async () => {
    fetchZones.mockRejectedValue(new Forbidden("zone:read"))
    createApi.mockResolvedValue({ employee: created, temporaryPassword: null })
    const { onSuccess } = renderForm()
    await goToLastStep()

    // Le spinner tient la place du champ le temps de la lecture, puis il disparaît sans rien afficher.
    await waitFor(() => expect(fetchZones).toHaveBeenCalledTimes(1))
    await waitFor(() =>
      expect(document.querySelector(".animate-spin")).not.toBeInTheDocument()
    )
    expect(queryField("Affectation")).not.toBeInTheDocument()
    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
    expect(fetchZones).toHaveBeenCalledTimes(1)

    fireEvent.click(button(EMPLOYEE.button.submitCreate))
    await waitFor(() => expect(onSuccess).toHaveBeenCalled())
    expect(createApi.mock.calls[0][0]).toMatchObject({ zoneIds: [] })
  })

  test("sans aucune zone définie : un message à la place du champ", async () => {
    fetchZones.mockResolvedValue(zonePage([]))
    renderForm()
    await goToLastStep()
    expect(
      await screen.findByText(EMPLOYEE.form.zones.empty)
    ).toBeInTheDocument()
    expect(queryField("Affectation")).not.toBeInTheDocument()
  })

  test("une panne du chargement : un message à la place du champ, la saisie n'est pas bloquée", async () => {
    fetchZones.mockRejectedValue(new Error("boom"))
    createApi.mockResolvedValue({ employee: created, temporaryPassword: null })
    const { onSuccess } = renderForm()
    await goToLastStep()

    expect(await screen.findByRole("alert")).toHaveTextContent(
      EMPLOYEE.form.zones.loadError
    )
    // Le champ est facultatif : on peut créer l'employé sans lui.
    fireEvent.click(button(EMPLOYEE.button.submitCreate))
    await waitFor(() => expect(onSuccess).toHaveBeenCalled())
  })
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
      // Le formulaire n'a pas encore de champ d'affectation : la liste vide du schéma part avec le reste.
      zoneIds: [],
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

describe("EmployeeForm — le champ email, sans bouton de vérification", () => {
  // Le bouton « Vérifier » (et ses états « Disponible » / « Indisponible ») n'existe plus dans le formulaire.
  const verifyButton = () =>
    screen.queryByRole("button", { name: /Vérifi|Disponible|Indisponible/ })

  async function openAccountStep() {
    renderForm()
    await fillProfile()
    await goToAccount()
  }

  test("l'étape du compte n'a pas de bouton de vérification : le libellé « Email » est seul sur sa ligne", async () => {
    await openAccountStep()

    expect(verifyButton()).not.toBeInTheDocument()
    expect(document.querySelector("[data-status]")).toBeNull()
    // Le libellé n'est plus dans une ligne qui porterait un complément à droite : son parent est le champ.
    const label = screen.getByText(EMPLOYEE.form.email, { selector: "label" })
    expect(label.parentElement).toHaveClass("flex-col")
    expect(label.parentElement).not.toHaveClass("justify-between")
  })

  test("le champ ne porte que le domaine verrouillé à sa droite : sa marge ne réserve que sa place", async () => {
    await openAccountStep()

    const domain = screen.getByText(`@${ACCOUNT_EMAIL_DOMAIN}`)
    const fieldBox = field(EMPLOYEE.form.email).parentElement as HTMLElement
    expect(fieldBox).toContainElement(domain)
    expect(field(EMPLOYEE.form.email)).toHaveClass("pr-32")
    expect(field(EMPLOYEE.form.email)).not.toHaveClass("pr-56")
    // Le domaine est le seul élément posé dans le champ, à droite du texte.
    expect(domain.parentElement?.querySelectorAll("button")).toHaveLength(0)
  })

  test("l'identifiant reste modifiable à la main : rien n'est demandé au serveur pendant la frappe", async () => {
    await openAccountStep()
    expect(field(EMPLOYEE.form.email)).toHaveValue("marc.dupont")

    type(EMPLOYEE.form.email, "m.dupont")
    type(EMPLOYEE.form.email, "m.dupont2")

    expect(field(EMPLOYEE.form.email)).toHaveValue("m.dupont2")
    expect(checkApi).not.toHaveBeenCalled()
  })

  test("c'est la création seule qui juge un identifiant : déjà pris, elle est refusée avec le message de l'API", async () => {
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
    expect(createApi).toHaveBeenCalledTimes(1)
    expect(onSuccess).not.toHaveBeenCalled()
    // On reste sur l'étape du compte, l'identifiant saisi est conservé, et aucune vérification n'a eu lieu.
    expect(field(EMPLOYEE.form.email)).toHaveValue("marc.dupont")
    expect(checkApi).not.toHaveBeenCalled()
  })

  test("un identifiant libre se crée sans rien vérifier avant", async () => {
    createApi.mockResolvedValue({ employee: created, temporaryPassword: null })
    const { onSuccess } = renderForm()
    await fillProfile()
    await goToAccount()

    fireEvent.click(button(EMPLOYEE.button.submitCreate))

    await waitFor(() => expect(onSuccess).toHaveBeenCalled())
    expect(createApi.mock.calls[0][0]).toMatchObject({ login: "marc.dupont" })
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

describe("EmployeeForm — le refus du serveur, en alerte sous le mot de passe", () => {
  const TAKEN = "Cet email est déjà utilisé."
  const FOLLOWING = 4 // Node.DOCUMENT_POSITION_FOLLOWING

  async function submitRefused(error: Error = new Conflict(TAKEN)) {
    createApi.mockRejectedValue(error)
    const { onSuccess } = renderForm()
    await fillProfile()
    await goToAccount()
    fireEvent.click(button(EMPLOYEE.button.submitCreate))
    return { onSuccess }
  }

  // Les valeurs successives de l'erreur données à la secousse, sans répétition : « refus, rien, refus ».
  const shakeErrors = () =>
    shakeSpy.mock.calls
      .map(([error]) => error)
      .filter((error, index, all) => index === 0 || error !== all[index - 1])

  test("aucune alerte tant que rien n'a été refusé", async () => {
    renderForm()
    await fillProfile()
    await goToAccount()
    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
  })

  test("un refus de l'API (identifiant déjà pris) s'affiche en alerte, avec son message", async () => {
    await submitRefused()
    const alert = await screen.findByRole("alert")
    expect(alert).toHaveTextContent(TAKEN)
    // L'habillage de l'alerte du formulaire de connexion.
    expect(alert).toHaveClass(
      "rounded-md",
      "bg-danger",
      "text-danger-foreground"
    )
  })

  test("l'alerte est sous le champ mot de passe (et son aide), avant les boutons", async () => {
    await submitRefused()
    const alert = await screen.findByRole("alert")

    const password = field(EMPLOYEE.form.password)
    const hint = screen.getByText(EMPLOYEE.form.passwordHint)
    expect(password.compareDocumentPosition(alert) & FOLLOWING).toBeTruthy()
    expect(hint.compareDocumentPosition(alert) & FOLLOWING).toBeTruthy()
    expect(
      alert.compareDocumentPosition(button(EMPLOYEE.button.submitCreate)) &
        FOLLOWING
    ).toBeTruthy()
    // Posée sous le dernier champ : marge dessus, pas dessous.
    expect(alert).toHaveClass("mt-5")
    expect(alert).not.toHaveClass("mb-5")
  })

  test("le toast reste affiché en plus de l'alerte", async () => {
    await submitRefused()
    await screen.findByRole("alert")
    expect(toast.error).toHaveBeenCalledWith({
      title: EMPLOYEE.error.create,
      description: TAKEN,
    })
  })

  test("on reste sur l'étape du compte, avec la saisie : la fenêtre ne se ferme pas", async () => {
    const { onSuccess } = await submitRefused()
    await screen.findByRole("alert")
    expect(onSuccess).not.toHaveBeenCalled()
    expect(field(EMPLOYEE.form.email)).toHaveValue("marc.dupont")
    expect(button(EMPLOYEE.button.submitCreate)).toBeEnabled()
  })

  test("une panne (aucun message de l'API) : un texte générique, jamais de détail technique", async () => {
    await submitRefused(new Error("connect ECONNREFUSED 10.0.0.3:5432"))
    const alert = await screen.findByRole("alert")
    expect(alert).toHaveTextContent(EMPLOYEE.error.create)
    expect(alert).not.toHaveTextContent(/ECONNREFUSED/)
  })

  test("le formulaire est secoué à chaque refus : le message, puis `null` au début de l'envoi suivant", async () => {
    // Une vraie requête met quelques millisecondes : l'état « en cours d'envoi » (erreur à `null`) a le temps
    // d'être affiché entre deux refus. Un refus simulé instantané serait regroupé avec lui par React.
    createApi.mockImplementation(
      () =>
        new Promise((_, reject) =>
          setTimeout(() => reject(new Conflict(TAKEN)), 30)
        )
    )
    renderForm()
    await fillProfile()
    await goToAccount()
    expect(shakeErrors()).toEqual([null])

    fireEvent.click(button(EMPLOYEE.button.submitCreate))
    await screen.findByRole("alert")
    expect(shakeErrors()).toEqual([null, TAKEN])

    // Deuxième envoi, même refus : l'erreur repasse par `null` (donc une seconde secousse).
    fireEvent.click(button(EMPLOYEE.button.submitCreate))
    await waitFor(() =>
      expect(shakeErrors()).toEqual([null, TAKEN, null, TAKEN])
    )
    expect(await screen.findByRole("alert")).toHaveTextContent(TAKEN)
  })

  test("pendant l'envoi suivant l'alerte disparaît : on ne montre pas un refus périmé", async () => {
    createApi.mockRejectedValueOnce(new Conflict(TAKEN))
    renderForm()
    await fillProfile()
    await goToAccount()
    fireEvent.click(button(EMPLOYEE.button.submitCreate))
    await screen.findByRole("alert")

    let finish!: (value: {
      employee: Employee
      temporaryPassword: null
    }) => void
    createApi.mockReturnValueOnce(new Promise((resolve) => (finish = resolve)))
    fireEvent.click(button(EMPLOYEE.button.submitCreate))

    await waitFor(() =>
      expect(screen.queryByRole("alert")).not.toBeInTheDocument()
    )
    finish({ employee: created, temporaryPassword: null })
  })

  test("un envoi réussi n'affiche aucune alerte", async () => {
    createApi.mockResolvedValue({ employee: created, temporaryPassword: null })
    const { onSuccess } = renderForm()
    await fillProfile()
    await goToAccount()
    fireEvent.click(button(EMPLOYEE.button.submitCreate))
    await waitFor(() => expect(onSuccess).toHaveBeenCalled())
    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
  })

  test("revenir à la fiche efface l'alerte : elle ne réapparaît pas en revenant au compte", async () => {
    await submitRefused()
    await screen.findByRole("alert")

    await goBack()
    await goToAccount()

    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
  })
})
