import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { NuqsTestingAdapter } from "nuqs/adapters/testing"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { ModalProvider } from "@/components/shared/Modals/modal-provider"
import { ACCOUNT } from "@/constants/account"
import { EMPLOYEE } from "@/constants/employee"
import { LIST } from "@/constants/list"
import type { Account } from "@/features/accounts/dto/schema"

import { fetchEmployeeGradesApi } from "@/app/(private)/dashboard/(entreprise)/employees/services/employees.api"
import { AccountsPageClient } from "../components/accounts-page-client"
import {
  fetchAccountCollectionApi,
  revokeAllAccountsSessionsApi,
} from "../services/accounts.api"
import type { AccountAbilities } from "../types/account"

vi.mock("../services/accounts.api", () => ({
  fetchAccountCollectionApi: vi.fn(),
  resetAccountPasswordApi: vi.fn(),
  revokeAccountSessionsApi: vi.fn(),
  revokeAccountsSessionsApi: vi.fn(),
  revokeAllAccountsSessionsApi: vi.fn(),
}))
// Le filtre « Rôle » lit les grades de la page Employés.
vi.mock(
  "@/app/(private)/dashboard/(entreprise)/employees/services/employees.api",
  async (importOriginal) => ({
    ...(await importOriginal<object>()),
    fetchEmployeeGradesApi: vi.fn(),
  })
)

// Les actions d'une ligne ouvrent des fenêtres (testées à part) : ici, on vérifie qu'elles
// reçoivent le compte de la ligne.
const rowActions = vi.hoisted(() => ({
  suspend: vi.fn(),
  lift: vi.fn(),
  changeRole: vi.fn(),
  resetPassword: vi.fn(),
  revokeSessions: vi.fn(),
  edit: vi.fn(),
  remove: vi.fn(),
}))
vi.mock("../hooks/use-account-row-actions", () => ({
  useAccountRowActions: () => rowActions,
}))

// Les actions groupées ouvrent les fenêtres de la page Employés (testées là-bas) : ici, on vérifie
// qu'elles reçoivent les comptes cochés qui les concernent.
const selectionActions = vi.hoisted(() => ({
  suspend: vi.fn(),
  lift: vi.fn(),
  changeRole: vi.fn(),
  revokeSessions: vi.fn(),
  remove: vi.fn(),
}))
vi.mock("../hooks/use-accounts-selection-actions", () => ({
  useAccountsSelectionActions: () => selectionActions,
}))

const fetchCollection = vi.mocked(fetchAccountCollectionApi)

const ALL: AccountAbilities = {
  currentUserId: "u-admin",
  canCreate: true,
  canSuspend: true,
  canLift: true,
  canChangeRole: true,
  canResetPassword: true,
  canRevokeSessions: true,
  canEdit: true,
  canDelete: true,
}

const NONE: AccountAbilities = {
  currentUserId: "u-admin",
  canCreate: false,
  canSuspend: false,
  canLift: false,
  canChangeRole: false,
  canResetPassword: false,
  canRevokeSessions: false,
  canEdit: false,
  canDelete: false,
}

const account = (overrides: Partial<Account>): Account => ({
  id: "u1",
  employeeId: "e1",
  firstName: "Dominic",
  lastName: "Weston",
  photoUrl: null,
  email: "dominic.weston@dynasty8.us",
  role: { id: "r4", name: "Agent", level: 4, kind: "custom" },
  suspended: false,
  lastSignInAt: new Date("2026-10-20T18:30:00"),
  createdAt: new Date("2026-10-01T10:00:00"),
  ...overrides,
})

const admin = account({
  id: "u-admin",
  employeeId: "e-admin",
  firstName: "Romy",
  lastName: "Lyons",
  email: "romy.lyons@dynasty8.us",
  role: { id: "r0", name: "Admin", level: 0, kind: "system" },
})
const weston = account({})
const dante = account({
  id: "u2",
  employeeId: "e2",
  firstName: "Spencer",
  lastName: "Dante",
  email: "spencer.dante@dynasty8.us",
  suspended: true,
  lastSignInAt: null,
})

const PAGE = {
  items: [admin, weston, dante],
  total: 3,
  page: 1,
  pageSize: 15,
  pageCount: 1,
}

function renderPage(abilities: AccountAbilities = ALL) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  })
  render(
    <QueryClientProvider client={queryClient}>
      <NuqsTestingAdapter hasMemory>
        <ModalProvider>
          <AccountsPageClient abilities={abilities} />
        </ModalProvider>
      </NuqsTestingAdapter>
    </QueryClientProvider>
  )
}

const menuButton = (name: string) =>
  screen.queryByRole("button", { name: `${LIST.table.actionsFor} ${name}` })

async function openMenu(name: string) {
  fireEvent.click(menuButton(name)!)
  await screen.findAllByRole("menuitem")
}

const itemNames = () =>
  screen.getAllByRole("menuitem").map((item) => item.textContent)

beforeEach(() => {
  cleanup()
  vi.resetAllMocks()
  vi.mocked(fetchEmployeeGradesApi).mockResolvedValue([])
  fetchCollection.mockResolvedValue(PAGE)
})

describe("AccountsPageClient", () => {
  test("demande la première page, les plus récents d'abord, et affiche chaque compte : nom, identifiant, rôle, statut, dernière connexion", async () => {
    renderPage()
    const table = await screen.findByRole("table", {
      name: ACCOUNT.table.label,
    })
    await within(table).findByText("Dominic Weston")

    expect(fetchCollection).toHaveBeenCalledWith(
      {
        page: 1,
        pageSize: 15,
        search: "",
        orderBy: "createdAt",
        orderDirection: "desc",
      },
      expect.anything()
    )
    expect(
      within(table).getByText("dominic.weston@dynasty8.us")
    ).toBeInTheDocument()
    expect(within(table).getAllByText("Agent")).toHaveLength(2)
    expect(
      within(table).getByText(ACCOUNT.status.suspended)
    ).toBeInTheDocument()
    // Spencer Dante n'a pas de session ouverte.
    expect(within(table).getByText(ACCOUNT.neverSignedIn)).toBeInTheDocument()
    expect(within(table).getAllByText("20/10/2026 18:30")).toHaveLength(2)
  })

  test("le compte connecté porte « Vous » et n'a pas de menu", async () => {
    renderPage()
    await screen.findByText("Romy Lyons")
    expect(screen.getAllByText(ACCOUNT.self)).toHaveLength(1)
    expect(menuButton("Romy Lyons")).toBeNull()
    expect(menuButton("Dominic Weston")).not.toBeNull()
  })

  test("un compte actif : suspendre, attribuer un rôle, réinitialiser le mot de passe, déconnecter tous les appareils, modifier, puis supprimer, toujours en dernier", async () => {
    renderPage()
    await screen.findByText("Dominic Weston")
    await openMenu("Dominic Weston")
    expect(itemNames()).toEqual([
      ACCOUNT.rowAction.suspend,
      ACCOUNT.rowAction.changeRole,
      ACCOUNT.rowAction.resetPassword,
      ACCOUNT.rowAction.revokeSessions,
      ACCOUNT.rowAction.edit,
      ACCOUNT.rowAction.delete,
    ])
  })

  test("un compte suspendu : « Lever la suspension » à la place de « Suspendre »", async () => {
    renderPage()
    await screen.findByText("Spencer Dante")
    await openMenu("Spencer Dante")
    expect(itemNames()).toEqual([
      ACCOUNT.rowAction.lift,
      ACCOUNT.rowAction.changeRole,
      ACCOUNT.rowAction.resetPassword,
      ACCOUNT.rowAction.revokeSessions,
      ACCOUNT.rowAction.edit,
      ACCOUNT.rowAction.delete,
    ])
  })

  test("une action refusée par les droits est omise ; sans aucun droit, pas de menu", async () => {
    renderPage({ ...NONE, canResetPassword: true })
    await screen.findByText("Dominic Weston")
    await openMenu("Dominic Weston")
    expect(itemNames()).toEqual([ACCOUNT.rowAction.resetPassword])

    cleanup()
    renderPage(NONE)
    await screen.findByText("Dominic Weston")
    expect(menuButton("Dominic Weston")).toBeNull()
  })

  test("chaque action reçoit le compte de la ligne", async () => {
    renderPage()
    await screen.findByText("Dominic Weston")
    await openMenu("Dominic Weston")
    fireEvent.click(
      screen.getByRole("menuitem", { name: ACCOUNT.rowAction.resetPassword })
    )
    expect(rowActions.resetPassword).toHaveBeenCalledWith(weston)

    await openMenu("Spencer Dante")
    fireEvent.click(
      screen.getByRole("menuitem", { name: ACCOUNT.rowAction.lift })
    )
    expect(rowActions.lift).toHaveBeenCalledWith(dante)
  })

  test("aucun compte : l'état vide de la page", async () => {
    fetchCollection.mockResolvedValue({ ...PAGE, items: [], total: 0 })
    renderPage()
    expect(await screen.findByText(ACCOUNT.empty.title)).toBeInTheDocument()
  })
})

describe("Supprimer", () => {
  test("ouvre la confirmation avec le compte de la ligne", async () => {
    renderPage()
    await screen.findByText("Dominic Weston")
    await openMenu("Dominic Weston")
    fireEvent.click(
      screen.getByRole("menuitem", { name: ACCOUNT.rowAction.delete })
    )
    expect(rowActions.remove).toHaveBeenCalledWith(weston)
  })

  test("sans `employee:delete` et `account:delete` (`canDelete`), l'action est omise", async () => {
    renderPage({ ...ALL, canDelete: false })
    await screen.findByText("Dominic Weston")
    await openMenu("Dominic Weston")
    expect(itemNames()).not.toContain(ACCOUNT.rowAction.delete)
  })
})

describe("Déconnecter tous les appareils et Modifier", () => {
  test("chaque action reçoit le compte de la ligne", async () => {
    renderPage()
    await screen.findByText("Dominic Weston")
    await openMenu("Dominic Weston")
    fireEvent.click(
      screen.getByRole("menuitem", { name: ACCOUNT.rowAction.revokeSessions })
    )
    expect(rowActions.revokeSessions).toHaveBeenCalledWith(weston)

    await openMenu("Dominic Weston")
    fireEvent.click(
      screen.getByRole("menuitem", { name: ACCOUNT.rowAction.edit })
    )
    expect(rowActions.edit).toHaveBeenCalledWith(weston)
  })
})

describe("Sélection et actions groupées", () => {
  const checkbox = (name: string) =>
    screen.getByRole("checkbox", { name: `${LIST.table.selectRow} ${name}` })

  test("son propre compte ne se coche pas", async () => {
    renderPage()
    await screen.findByText("Romy Lyons")
    expect(checkbox("Romy Lyons")).toHaveAttribute("aria-disabled", "true")
    expect(checkbox("Dominic Weston")).not.toHaveAttribute(
      "aria-disabled",
      "true"
    )
  })

  test("un compte actif et un suspendu cochés : suspendre, lever, attribuer un rôle, déconnecter, puis supprimer en dernier ; chacune reçoit les comptes qu'elle concerne", async () => {
    renderPage()
    await screen.findByText("Dominic Weston")
    fireEvent.click(checkbox("Dominic Weston"))
    fireEvent.click(checkbox("Spencer Dante"))

    const labels = [
      ACCOUNT.button.suspendMany,
      ACCOUNT.button.liftMany,
      ACCOUNT.button.changeRoleMany,
      ACCOUNT.button.revokeSessionsMany,
      ACCOUNT.button.deleteMany,
    ]
    await screen.findByRole("button", { name: ACCOUNT.button.deleteMany })
    const items = labels.map((name) => screen.getByRole("button", { name }))
    // Dans cet ordre : chaque bouton précède le suivant dans la barre.
    items
      .slice(1)
      .forEach((item, index) =>
        expect(
          items[index].compareDocumentPosition(item) &
            Node.DOCUMENT_POSITION_FOLLOWING
        ).toBeTruthy()
      )

    fireEvent.click(items[0])
    expect(selectionActions.suspend).toHaveBeenCalledWith([weston])
    fireEvent.click(items[1])
    expect(selectionActions.lift).toHaveBeenCalledWith([dante])
    fireEvent.click(items[2])
    expect(selectionActions.changeRole).toHaveBeenCalledWith([weston, dante])
    fireEvent.click(items[3])
    expect(selectionActions.revokeSessions).toHaveBeenCalledWith([
      weston,
      dante,
    ])
    fireEvent.click(items[4])
    expect(selectionActions.remove).toHaveBeenCalledWith([weston, dante])
  })

  test("sans aucun droit d'action groupée, pas de cases", async () => {
    renderPage({ ...NONE, canResetPassword: true })
    await screen.findByText("Dominic Weston")
    expect(screen.queryAllByRole("checkbox")).toHaveLength(0)
  })
})

describe("Tout déconnecter", () => {
  test("confirmé, ferme les sessions de tous les comptes que l'on gère", async () => {
    vi.mocked(revokeAllAccountsSessionsApi).mockResolvedValue({ count: 2 })
    renderPage()
    await screen.findByText("Dominic Weston")

    fireEvent.click(
      screen.getByRole("button", { name: ACCOUNT.button.revokeAll })
    )
    const dialog = await screen.findByRole("alertdialog")
    expect(
      within(dialog).getByText(ACCOUNT.revokeAll.description)
    ).toBeInTheDocument()
    fireEvent.click(
      within(dialog).getByRole("button", { name: ACCOUNT.button.revokeAll })
    )

    await waitFor(() =>
      expect(revokeAllAccountsSessionsApi).toHaveBeenCalledTimes(1)
    )
  })

  test("sans `account:revoke-sessions`, pas de bouton", async () => {
    renderPage({ ...ALL, canRevokeSessions: false })
    await screen.findByText("Dominic Weston")
    expect(
      screen.queryByRole("button", { name: ACCOUNT.button.revokeAll })
    ).toBeNull()
  })
})

describe("Créer un compte", () => {
  test("ouvre la fenêtre d'ajout de la page Employés (le compte naît avec sa fiche)", async () => {
    renderPage()
    await screen.findByText("Dominic Weston")
    fireEvent.click(screen.getByRole("button", { name: ACCOUNT.button.create }))
    expect(
      await screen.findByRole("dialog", { name: EMPLOYEE.form.createTitle })
    ).toBeInTheDocument()
  })

  test("sans `employee:create` et `account:create` (`canCreate`), pas de bouton", async () => {
    renderPage({ ...ALL, canCreate: false })
    await screen.findByText("Dominic Weston")
    expect(
      screen.queryByRole("button", { name: ACCOUNT.button.create })
    ).toBeNull()
  })
})
