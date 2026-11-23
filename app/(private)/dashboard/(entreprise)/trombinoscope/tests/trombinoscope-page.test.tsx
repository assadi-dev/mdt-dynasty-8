import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { NuqsTestingAdapter } from "nuqs/adapters/testing"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { fetchEmployeeApi } from "@/app/(private)/dashboard/(entreprise)/employees/services/employees.api"
import { ModalProvider } from "@/components/shared/Modals/modal-provider"
import { EMPLOYEE } from "@/constants/employee"
import { LIST } from "@/constants/list"
import { TEAM_MEMBER } from "@/constants/team-member"
import { NotFound } from "@/core/http/http-errors"
import type { Employee, TeamMember } from "@/features/employees/dto/schema"
import { toast } from "@/lib/toaster"

import { TrombinoscopePageClient } from "../components/trombinoscope-page-client"
import { fetchTeamMemberCollectionApi } from "../services/team-members.api"
import type { TeamMemberAbilities } from "../types/team-member"

vi.mock("@/lib/toaster", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}))
vi.mock("../services/team-members.api", () => ({
  fetchTeamMemberCollectionApi: vi.fn(),
}))
// La fiche entière que la fenêtre d'un membre lit (page Employés) : `employee:read`.
vi.mock(
  "@/app/(private)/dashboard/(entreprise)/employees/services/employees.api",
  () => ({ fetchEmployeeApi: vi.fn() })
)

const fetchCollection = vi.mocked(fetchTeamMemberCollectionApi)
const fetchEmployee = vi.mocked(fetchEmployeeApi)

const CAN_READ: TeamMemberAbilities = { canReadEmployee: true }
const CANNOT_READ: TeamMemberAbilities = { canReadEmployee: false }

const PATRON = { id: "r1", name: "Patron", level: 1, kind: "default" as const }
const EMPLOYE = {
  id: "r2",
  name: "Employé",
  level: 2,
  kind: "default" as const,
}

// Trois membres dans l'ordre que l'API rend : le Patron d'abord, puis par nom.
const romy: TeamMember = {
  id: "m1",
  firstName: "Romy",
  lastName: "Lyons",
  phone: "555-7756",
  photoUrl: "https://stockage.test/photos/romy.jpg?signature=abc",
  role: PATRON,
}
const dominic: TeamMember = {
  id: "m2",
  firstName: "Dominic",
  lastName: "Weston",
  phone: "555-1728",
  photoUrl: null,
  role: EMPLOYE,
}
const owen: TeamMember = {
  id: "m3",
  firstName: "Owen",
  lastName: "Carter",
  phone: "",
  photoUrl: null,
  role: null,
}
const MEMBERS = [romy, dominic, owen]

const pageOf = (items: TeamMember[], pageCount = 1, total = items.length) => ({
  items,
  total,
  page: 1,
  pageSize: 15,
  pageCount,
})

function renderPage(
  searchParams = "",
  abilities: TeamMemberAbilities = CANNOT_READ
) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  })
  const onUrlUpdate = vi.fn<(queryString: string) => void>()
  render(
    <QueryClientProvider client={queryClient}>
      {/* `hasMemory` : l'adaptateur garde l'URL entre deux mises à jour, comme le routeur. */}
      <NuqsTestingAdapter
        hasMemory
        searchParams={searchParams}
        onUrlUpdate={({ queryString }) => onUrlUpdate(queryString)}
      >
        {/* Comme `Providers` : la fenêtre d'un membre s'ouvre par le ModalProvider. */}
        <ModalProvider>
          <TrombinoscopePageClient abilities={abilities} />
        </ModalProvider>
      </NuqsTestingAdapter>
    </QueryClientProvider>
  )
  return { onUrlUpdate }
}

const card = (name: string) =>
  screen.getByText(name).closest("li") as HTMLElement

// Le nom (« Prénom Nom ») de chaque carte de la page, dans l'ordre.
const shownNames = () =>
  screen
    .getAllByRole("listitem")
    .map((item) => item.querySelector("span[title]")?.textContent)

const lastQuery = (onUrlUpdate: ReturnType<typeof vi.fn>) =>
  onUrlUpdate.mock.calls.at(-1)?.[0] as string | undefined

beforeEach(() => {
  vi.clearAllMocks()
  fetchCollection.mockResolvedValue(pageOf(MEMBERS))
})

describe("liste", () => {
  test("affiche l'équipe dans l'ordre de l'API, « Prénom Nom », avec le nombre de membres", async () => {
    renderPage()

    await screen.findByText("Romy Lyons")
    // « Prénom Nom », jamais « Nom Prénom » (règle 20 de `convention-code.md`).
    expect(shownNames()).toEqual([
      "Romy Lyons",
      "Dominic Weston",
      "Owen Carter",
    ])
    expect(screen.getByText("3 membres")).toBeInTheDocument()
    expect(
      screen.getByRole("searchbox", { name: TEAM_MEMBER.search.label })
    ).toHaveAttribute("placeholder", TEAM_MEMBER.search.placeholder)
    // Lecture seule : aucun bouton d'ajout ni de sélection.
    expect(
      screen.queryByRole("button", { name: /Ajouter|Sélectionner/ })
    ).not.toBeInTheDocument()
  })

  test("demande les derniers arrivés d'abord : tri par date de création décroissante, 15 membres par page", async () => {
    renderPage()
    await screen.findByText("Romy Lyons")

    expect(fetchCollection).toHaveBeenCalledWith(
      {
        page: 1,
        pageSize: 15,
        search: "",
        orderBy: "createdAt",
        orderDirection: "desc",
      },
      expect.any(AbortSignal)
    )
  })

  test("un seul membre : le nombre est au singulier", async () => {
    fetchCollection.mockResolvedValue(pageOf([romy]))
    renderPage()
    expect(await screen.findByText("1 membre")).toBeInTheDocument()
  })

  test("les cartes ne sont pas des liens : un clic ouvre une fenêtre, il ne change pas de page", async () => {
    renderPage()
    await screen.findByText("Romy Lyons")
    expect(screen.queryByRole("link")).not.toBeInTheDocument()
  })

  test("squelettes au premier chargement, sans « 0 membre » affiché à tort", async () => {
    fetchCollection.mockReturnValue(new Promise(() => {}))
    renderPage()

    expect(
      screen.getByRole("list", { name: TEAM_MEMBER.card.list })
    ).toHaveAttribute("aria-busy", "true")
    expect(screen.getAllByRole("listitem")).toHaveLength(10)
    expect(screen.queryByText(/membre/)).not.toBeInTheDocument()
  })

  test("mobile : deux cartes par ligne, puis des colonnes de 190 px minimum dès sm", async () => {
    renderPage()
    await screen.findByText("Romy Lyons")

    // jsdom ne calcule pas le CSS : on vérifie les classes responsive posées.
    expect(
      screen.getByRole("list", { name: TEAM_MEMBER.card.list })
    ).toHaveClass(
      "grid-cols-2",
      "sm:grid-cols-[repeat(auto-fill,minmax(190px,1fr))]"
    )
  })
})

describe("carte", () => {
  test("le grade est une pastille : dorée avec une couronne pour le Patron, de verre pour les autres", async () => {
    renderPage()
    await screen.findByText("Romy Lyons")

    const patron = within(card("Romy Lyons")).getByText("Patron")
    expect(patron.parentElement).toHaveClass("bg-primary", "text-primary-foreground")
    expect(patron.parentElement?.querySelector("svg")).toHaveClass(
      "lucide-crown"
    )

    const employe = within(card("Dominic Weston")).getByText("Employé")
    expect(employe.parentElement).not.toHaveClass("bg-primary")
    expect(employe.parentElement?.querySelector("svg")).toHaveClass(
      "lucide-briefcase"
    )
  })

  test("un compte sans rôle : « Sans grade »", async () => {
    renderPage()
    await screen.findByText("Owen Carter")
    expect(
      within(card("Owen Carter")).getByText(TEAM_MEMBER.card.noRole)
    ).toBeInTheDocument()
  })

  test("avec une photo, elle remplit la carte ; sans photo, un monogramme et « Photo non renseignée »", async () => {
    renderPage()
    await screen.findByText("Romy Lyons")

    const photo = card("Romy Lyons").querySelector("img")
    expect(photo).toHaveAttribute("src", romy.photoUrl)
    // Décorative : le nom est écrit sur la carte.
    expect(photo).toHaveAttribute("alt", "")
    expect(
      within(card("Romy Lyons")).queryByText(TEAM_MEMBER.card.noPhoto)
    ).not.toBeInTheDocument()

    const noPhoto = within(card("Dominic Weston"))
    expect(card("Dominic Weston").querySelector("img")).toBeNull()
    // Les initiales suivent l'ordre « Prénom Nom ».
    expect(noPhoto.getByText("DW")).toBeInTheDocument()
    expect(noPhoto.getByText(TEAM_MEMBER.card.noPhoto)).toBeInTheDocument()
  })

  test("une photo qui ne charge pas (signature périmée) laisse place au monogramme", async () => {
    renderPage()
    await screen.findByText("Romy Lyons")

    fireEvent.error(card("Romy Lyons").querySelector("img") as HTMLElement)

    const romyCard = within(card("Romy Lyons"))
    expect(card("Romy Lyons").querySelector("img")).toBeNull()
    expect(romyCard.getByText("RL")).toBeInTheDocument()
    expect(romyCard.getByText(TEAM_MEMBER.card.noPhoto)).toBeInTheDocument()
  })

  test("le numéro s'affiche seul, sans « Appeler », au repos comme au survol", async () => {
    renderPage()
    await screen.findByText("Romy Lyons")

    const dominicCard = within(card("Dominic Weston"))
    // Le numéro est tout le texte de la pastille : rien ne s'y ajoute au survol.
    const number = dominicCard.getByText("555-1728")
    expect(number.textContent).toBe("555-1728")
    expect(number.parentElement?.textContent).toBe("555-1728")
    expect(screen.queryByText(/Appeler/)).not.toBeInTheDocument()
  })

  test("au survol, la pastille passe à l'or et le bouton de copie apparaît, en fondu", async () => {
    renderPage()
    await screen.findByText("Romy Lyons")

    // jsdom ne calcule pas le survol : on vérifie les classes posées. Le même fondu (250 ms,
    // `ease-out`) pour la carte, la pastille et le bouton, pour qu'ils arrivent ensemble.
    const article = card("Dominic Weston").querySelector("article")
    expect(article).toHaveClass(
      "group",
      "transition-[border-color,box-shadow]",
      "duration-250",
      "ease-out",
      "hover:border-primary-edge",
      "hover:shadow-lux-gold"
    )

    const chip = within(card("Dominic Weston"))
      .getByText("555-1728")
      .closest("span.flex-1")
    expect(chip).toHaveClass(
      "bg-accent/70",
      "duration-250",
      "ease-out",
      "motion-reduce:transition-none",
      "group-hover:bg-primary",
      "group-focus-within:bg-primary"
    )

    // Au repos le bouton est replié, transparent, un peu décalé et réduit ; au survol (ou au focus)
    // il s'ouvre, se fond, glisse et grandit. Sur écran tactile, il est déjà ouvert.
    const button = screen.getByRole("button", {
      name: `${TEAM_MEMBER.card.copyPhone} Dominic Weston`,
    })
    expect(button).toHaveClass(
      "w-0",
      "translate-x-2",
      "scale-75",
      "opacity-0",
      "transition-[width,margin,opacity,translate,scale,background-color]",
      "duration-250",
      "ease-out",
      "motion-reduce:transition-none"
    )
    for (const variant of [
      "group-hover",
      "group-focus-within",
      "pointer-coarse",
    ]) {
      expect(button).toHaveClass(
        `${variant}:w-[30px]`,
        `${variant}:translate-x-0`,
        `${variant}:scale-100`,
        `${variant}:opacity-100`
      )
    }
  })

  test("sans numéro : « Aucun numéro » et aucun bouton de copie", async () => {
    renderPage()
    await screen.findByText("Owen Carter")

    const owenCard = within(card("Owen Carter"))
    expect(owenCard.getByText(TEAM_MEMBER.card.noPhone)).toBeInTheDocument()
    expect(
      owenCard.queryByRole("button", { name: /Copier/ })
    ).not.toBeInTheDocument()
  })

  describe("copier le numéro", () => {
    const writeText = vi.fn()
    beforeEach(() => {
      writeText.mockReset().mockResolvedValue(undefined)
      Object.assign(navigator, { clipboard: { writeText } })
    })

    test("le bouton nommé d'après le membre copie son numéro et le dit par un toast", async () => {
      renderPage()
      await screen.findByText("Romy Lyons")

      await act(async () => {
        fireEvent.click(
          screen.getByRole("button", {
            name: `${TEAM_MEMBER.card.copyPhone} Dominic Weston`,
          })
        )
      })

      expect(writeText).toHaveBeenCalledWith("555-1728")
      expect(toast.success).toHaveBeenCalledWith({
        title: TEAM_MEMBER.success.copyPhone,
      })
    })

    test("un presse-papiers refusé : toast d'erreur", async () => {
      writeText.mockRejectedValue(new Error("refusé"))
      renderPage()
      await screen.findByText("Romy Lyons")

      await act(async () => {
        fireEvent.click(
          screen.getByRole("button", {
            name: `${TEAM_MEMBER.card.copyPhone} Romy Lyons`,
          })
        )
      })

      expect(toast.error).toHaveBeenCalledWith({
        title: TEAM_MEMBER.error.copyPhone,
      })
    })
  })
})

const DOMINIC_RECORD: Employee = {
  id: "m2",
  firstName: "Dominic",
  lastName: "Weston",
  gender: "male",
  birthDate: "1994-04-12",
  phone: "555-1728",
  iban: "FR7630006000011234567890189",
  sectors: [],
  zones: [{ id: "z1", name: "Nord" }],
  photoId: null,
  photoUrl: null,
  account: {
    id: "u2",
    email: "dominic.weston@dynasty8.us",
    suspended: false,
    role: { id: "r2", name: "Employé", level: 2, kind: "default" },
  },
  createdAt: new Date("2026-10-01T10:00:00Z"),
  updatedAt: new Date("2026-10-02T10:00:00Z"),
}

const openMember = (name: string) =>
  fireEvent.click(
    screen.getByRole("button", { name: `${TEAM_MEMBER.card.open} ${name}` })
  )

describe("fenêtre de fiche", () => {
  const writeText = vi.fn()
  beforeEach(() => {
    writeText.mockReset().mockResolvedValue(undefined)
    Object.assign(navigator, { clipboard: { writeText } })
    fetchEmployee.mockResolvedValue(DOMINIC_RECORD)
  })

  test("un clic sur la carte ouvre une fenêtre nommée d'après le membre : nom, grade, numéro", async () => {
    renderPage()
    await screen.findByText("Dominic Weston")

    openMember("Dominic Weston")

    const dialog = await screen.findByRole("dialog", { name: "Dominic Weston" })
    expect(within(dialog).getByText("Employé")).toBeInTheDocument()
    expect(within(dialog).getByText("555-1728")).toBeInTheDocument()
    // Largeur `md` (448 px) : `sm` serrait la fiche.
    expect(dialog).toHaveClass("sm:max-w-md")
  })

  test("sans `employee:read` : la fiche n'est pas lue, la fenêtre le dit et ne montre ni IBAN ni compte", async () => {
    renderPage("", CANNOT_READ)
    await screen.findByText("Dominic Weston")

    openMember("Dominic Weston")

    const dialog = await screen.findByRole("dialog", { name: "Dominic Weston" })
    expect(
      within(dialog).getByText(TEAM_MEMBER.detail.restricted)
    ).toBeInTheDocument()
    expect(within(dialog).queryByText(EMPLOYEE.detail.iban)).toBeNull()
    expect(within(dialog).queryByText(EMPLOYEE.detail.account)).toBeNull()
    expect(fetchEmployee).not.toHaveBeenCalled()
  })

  test("avec `employee:read` : lit la fiche et montre IBAN, genre, naissance, affectation et compte", async () => {
    renderPage("", CAN_READ)
    await screen.findByText("Dominic Weston")

    openMember("Dominic Weston")

    const dialog = await screen.findByRole("dialog", { name: "Dominic Weston" })
    expect(
      await within(dialog).findByText("FR7630006000011234567890189")
    ).toBeInTheDocument()
    expect(fetchEmployee).toHaveBeenCalledWith("m2", expect.any(AbortSignal))
    expect(within(dialog).getByText(EMPLOYEE.gender.male)).toBeInTheDocument()
    expect(within(dialog).getByText("12 avril 1994")).toBeInTheDocument()
    expect(within(dialog).getByText("Nord")).toBeInTheDocument()
    expect(
      within(dialog).getByText("dominic.weston@dynasty8.us")
    ).toBeInTheDocument()
    expect(
      within(dialog).getByText(EMPLOYEE.detail.accountActive)
    ).toBeInTheDocument()
    expect(within(dialog).queryByText(TEAM_MEMBER.detail.restricted)).toBeNull()
  })

  test("sans date de naissance ni affectation : des tirets et « Non affecté »", async () => {
    fetchEmployee.mockResolvedValue({
      ...DOMINIC_RECORD,
      birthDate: "",
      zones: [],
    })
    renderPage("", CAN_READ)
    await screen.findByText("Dominic Weston")

    openMember("Dominic Weston")

    const dialog = await screen.findByRole("dialog", { name: "Dominic Weston" })
    expect(await within(dialog).findByText(EMPLOYEE.noZone)).toBeInTheDocument()
    expect(within(dialog).getByText(EMPLOYEE.noValue)).toBeInTheDocument()
  })

  test("le compte suspendu est signalé", async () => {
    fetchEmployee.mockResolvedValue({
      ...DOMINIC_RECORD,
      account: { ...DOMINIC_RECORD.account!, suspended: true },
    })
    renderPage("", CAN_READ)
    await screen.findByText("Dominic Weston")

    openMember("Dominic Weston")

    const dialog = await screen.findByRole("dialog", { name: "Dominic Weston" })
    expect(
      await within(dialog).findByText(EMPLOYEE.detail.accountSuspended)
    ).toBeInTheDocument()
  })

  test("pendant la lecture, la fenêtre montre déjà le nom et le numéro, et un chargement", async () => {
    fetchEmployee.mockReturnValue(new Promise(() => {}))
    renderPage("", CAN_READ)
    await screen.findByText("Dominic Weston")

    openMember("Dominic Weston")

    const dialog = await screen.findByRole("dialog", { name: "Dominic Weston" })
    expect(within(dialog).getByText("555-1728")).toBeInTheDocument()
    expect(
      within(dialog).getByRole("status", { name: EMPLOYEE.detail.loading })
    ).toBeInTheDocument()
  })

  test("fiche introuvable (supprimée entre-temps) : le message, sans « Réessayer »", async () => {
    fetchEmployee.mockRejectedValue(new NotFound(EMPLOYEE.detail.notFound))
    renderPage("", CAN_READ)
    await screen.findByText("Dominic Weston")

    openMember("Dominic Weston")

    const dialog = await screen.findByRole("dialog", { name: "Dominic Weston" })
    expect(
      await within(dialog).findByText(EMPLOYEE.detail.notFound)
    ).toBeInTheDocument()
    expect(
      within(dialog).queryByRole("button", { name: EMPLOYEE.detail.retry })
    ).toBeNull()
  })

  test("une panne de lecture : « Réessayer » relance la lecture", async () => {
    fetchEmployee.mockRejectedValueOnce(new Error("panne"))
    renderPage("", CAN_READ)
    await screen.findByText("Dominic Weston")

    openMember("Dominic Weston")

    const dialog = await screen.findByRole("dialog", { name: "Dominic Weston" })
    fireEvent.click(
      await within(dialog).findByRole("button", {
        name: EMPLOYEE.detail.retry,
      })
    )

    expect(
      await within(dialog).findByText("FR7630006000011234567890189")
    ).toBeInTheDocument()
    expect(fetchEmployee).toHaveBeenCalledTimes(2)
  })

  test("copier le numéro, l'IBAN et l'email de la fenêtre : un toast chacun", async () => {
    renderPage("", CAN_READ)
    await screen.findByText("Dominic Weston")
    openMember("Dominic Weston")
    const dialog = await screen.findByRole("dialog", { name: "Dominic Weston" })
    await within(dialog).findByText("FR7630006000011234567890189")

    await act(async () => {
      fireEvent.click(
        within(dialog).getByRole("button", { name: EMPLOYEE.detail.copyPhone })
      )
    })
    expect(writeText).toHaveBeenLastCalledWith("555-1728")
    expect(toast.success).toHaveBeenLastCalledWith({
      title: TEAM_MEMBER.success.copyPhone,
    })

    await act(async () => {
      fireEvent.click(
        within(dialog).getByRole("button", { name: EMPLOYEE.detail.copyIban })
      )
    })
    expect(writeText).toHaveBeenLastCalledWith("FR7630006000011234567890189")
    expect(toast.success).toHaveBeenLastCalledWith({
      title: EMPLOYEE.success.copyIban,
    })

    await act(async () => {
      fireEvent.click(
        within(dialog).getByRole("button", {
          name: `${EMPLOYEE.detail.copyEmail} dominic.weston@dynasty8.us`,
        })
      )
    })
    expect(writeText).toHaveBeenLastCalledWith("dominic.weston@dynasty8.us")
    expect(toast.success).toHaveBeenLastCalledWith({
      title: EMPLOYEE.success.copyEmail,
    })
  })

  test("le bouton de copie de la carte copie le numéro sans ouvrir la fenêtre", async () => {
    renderPage()
    await screen.findByText("Dominic Weston")

    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", {
          name: `${TEAM_MEMBER.card.copyPhone} Dominic Weston`,
        })
      )
    })

    expect(writeText).toHaveBeenCalledWith("555-1728")
    expect(screen.queryByRole("dialog")).toBeNull()
  })

  test("la croix ferme la fenêtre", async () => {
    renderPage()
    await screen.findByText("Dominic Weston")
    openMember("Dominic Weston")
    const dialog = await screen.findByRole("dialog", { name: "Dominic Weston" })

    fireEvent.click(
      within(dialog).getByRole("button", { name: EMPLOYEE.detail.close })
    )

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
  })

  test("chaque carte ouvre sa propre fiche : le grade de Romy, pas celui de Dominic", async () => {
    renderPage()
    await screen.findByText("Romy Lyons")

    openMember("Romy Lyons")

    const dialog = await screen.findByRole("dialog", { name: "Romy Lyons" })
    expect(within(dialog).getByText("Patron")).toBeInTheDocument()
    expect(within(dialog).getByText("555-7756")).toBeInTheDocument()
  })

  test("un membre sans grade ni numéro : « Sans grade » et un tiret", async () => {
    renderPage()
    await screen.findByText("Owen Carter")

    openMember("Owen Carter")

    const dialog = await screen.findByRole("dialog", { name: "Owen Carter" })
    expect(
      within(dialog).getByText(TEAM_MEMBER.card.noRole)
    ).toBeInTheDocument()
    expect(within(dialog).getByText(EMPLOYEE.noValue)).toBeInTheDocument()
  })
})

describe("recherche", () => {
  test("part vers l'API après une pause de frappe, ramène en première page et s'écrit dans l'URL", async () => {
    const { onUrlUpdate } = renderPage("?page=2")
    await screen.findByText("Romy Lyons")
    fetchCollection.mockResolvedValue(pageOf([dominic]))

    fireEvent.change(
      screen.getByRole("searchbox", { name: TEAM_MEMBER.search.label }),
      { target: { value: "weston" } }
    )

    await waitFor(() => expect(shownNames()).toEqual(["Dominic Weston"]), {
      timeout: 2000,
    })
    expect(lastQuery(onUrlUpdate)).toBe("?search=weston")
    expect(fetchCollection).toHaveBeenLastCalledWith(
      expect.objectContaining({ search: "weston", page: 1 }),
      expect.any(AbortSignal)
    )
  })

  test("aucun résultat : message et bouton pour effacer la recherche", async () => {
    fetchCollection.mockResolvedValue(pageOf([], 0))
    const { onUrlUpdate } = renderPage("?search=zzzz")

    expect(
      await screen.findByText(TEAM_MEMBER.empty.searchTitle)
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("navigation", { name: LIST.pagination.label })
    ).not.toBeInTheDocument()
    // La recherche ne laisse personne : la pastille le dit (« 0 membre », singulier en français).
    expect(screen.getByText("0 membre")).toBeInTheDocument()

    fetchCollection.mockResolvedValue(pageOf(MEMBERS))
    fireEvent.click(
      screen.getByRole("button", { name: TEAM_MEMBER.search.reset })
    )

    expect(await screen.findByText("Romy Lyons")).toBeInTheDocument()
    expect(lastQuery(onUrlUpdate)).toBe("")
  })

  test("aucun employé et aucune recherche : « Aucun membre », sans bouton d'effacement", async () => {
    fetchCollection.mockResolvedValue(pageOf([], 0))
    renderPage()

    expect(await screen.findByText(TEAM_MEMBER.empty.title)).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: TEAM_MEMBER.search.reset })
    ).not.toBeInTheDocument()
  })
})

describe("pagination", () => {
  test("pas de pagination sans résultat ; sinon « Page 1 sur N » et le choix de la taille", async () => {
    fetchCollection.mockResolvedValue(pageOf(MEMBERS, 3, 41))
    renderPage()

    await screen.findByText("Romy Lyons")
    expect(screen.getByText("Page 1 sur 3")).toBeInTheDocument()
    expect(screen.getByText("41 membres")).toBeInTheDocument()
    expect(
      screen.getByRole("combobox", { name: LIST.pagination.perPageLabel })
    ).toHaveTextContent("15")
  })

  test("la page suivante part vers l'API et s'écrit dans l'URL", async () => {
    fetchCollection.mockResolvedValue(pageOf(MEMBERS, 3, 41))
    const { onUrlUpdate } = renderPage()
    await screen.findByText("Page 1 sur 3")

    fireEvent.click(screen.getByRole("button", { name: LIST.pagination.next }))

    await waitFor(() => expect(lastQuery(onUrlUpdate)).toBe("?page=2"))
    await waitFor(() =>
      expect(fetchCollection).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 2 }),
        expect.any(AbortSignal)
      )
    )
  })

  test("une page au-delà de la dernière ramène à la dernière page qui existe", async () => {
    fetchCollection.mockResolvedValue(pageOf(MEMBERS, 3, 41))
    const { onUrlUpdate } = renderPage("?page=9")

    await waitFor(() => expect(lastQuery(onUrlUpdate)).toBe("?page=3"))
  })
})

describe("erreur", () => {
  test("le chargement échoue : message et « Réessayer », pas de nombre de membres", async () => {
    fetchCollection.mockRejectedValueOnce(new Error("panne"))
    renderPage()

    expect(await screen.findByRole("alert")).toHaveTextContent(LIST.error.title)
    expect(screen.queryByText(/membre/)).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: LIST.error.retry }))

    expect(await screen.findByText("Romy Lyons")).toBeInTheDocument()
    expect(screen.getByText("3 membres")).toBeInTheDocument()
  })
})
