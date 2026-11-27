import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { NuqsTestingAdapter } from "nuqs/adapters/testing"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { ModalProvider } from "@/components/shared/Modals/modal-provider"
import { ROLE } from "@/constants/role"
import type { RoleListItem } from "@/features/roles/dto/schema"
import {
  ALL_PERMISSIONS,
  grantablePermissions,
} from "@/features/roles/entities/permissions"
import { toast } from "@/lib/toaster"

import { RolesPageClient } from "../components/roles-page-client"
import {
  createRoleApi,
  fetchRoleCollectionApi,
  fetchRoleMembersApi,
  removeRoleApi,
  updateRoleApi,
} from "../services/roles.api"
import type { RoleAbilities } from "../types/role"

vi.mock("../services/roles.api", () => ({
  fetchRoleCollectionApi: vi.fn(),
  fetchRoleMembersApi: vi.fn(),
  createRoleApi: vi.fn(),
  updateRoleApi: vi.fn(),
  removeRoleApi: vi.fn(),
}))
vi.mock("@/lib/toaster", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}))
// Les rôles se relisent aussi sur d'autres pages : leurs clés suffisent, sans charger leurs services.
vi.mock(
  "@/app/(private)/dashboard/(entreprise)/employees/services/employees.queries",
  () => ({ EMPLOYEES: { grades: ["g"], collection: ["c"] } })
)
vi.mock(
  "@/app/(private)/dashboard/(entreprise)/trombinoscope/services/team-members.queries",
  () => ({ TEAM_MEMBERS: { collection: ["t"] } })
)

const fetchCollection = vi.mocked(fetchRoleCollectionApi)
const fetchMembers = vi.mocked(fetchRoleMembersApi)
const create = vi.mocked(createRoleApi)
const update = vi.mocked(updateRoleApi)
const remove = vi.mocked(removeRoleApi)

const role = (overrides: Partial<RoleListItem>): RoleListItem => ({
  id: "manager",
  name: "Manager",
  level: 2,
  kind: "custom",
  permissions: ["client:read", "client:create"],
  memberCount: 2,
  editable: true,
  ...overrides,
})

const ADMIN = role({
  id: "admin",
  name: "Admin",
  level: 0,
  kind: "system",
  permissions: [...ALL_PERMISSIONS],
  memberCount: 1,
  editable: false,
})
const PATRON = role({
  id: "patron",
  name: "Patron",
  level: 1,
  kind: "default",
  permissions: ALL_PERMISSIONS.filter((p) => p !== "role:delete"),
  memberCount: 1,
  editable: false,
})
const MANAGER = role({})
const AGENT = role({
  id: "agent",
  name: "Agent",
  level: 3,
  permissions: ["client:read"],
  memberCount: 0,
})
const ROLES = [ADMIN, PATRON, MANAGER, AGENT]

const ALL: RoleAbilities = {
  canCreate: true,
  canUpdate: true,
  canDelete: true,
  actorLevel: 0,
  grantable: grantablePermissions(ALL_PERMISSIONS),
}

function renderPage(searchParams = "", abilities: RoleAbilities = ALL) {
  const onUrlUpdate = vi.fn<(queryString: string) => void>()
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  })
  render(
    <QueryClientProvider client={queryClient}>
      <NuqsTestingAdapter
        hasMemory
        searchParams={searchParams}
        onUrlUpdate={({ queryString }) => onUrlUpdate(queryString)}
      >
        <ModalProvider>
          <RolesPageClient abilities={abilities} />
        </ModalProvider>
      </NuqsTestingAdapter>
    </QueryClientProvider>
  )
  return { lastUrl: () => onUrlUpdate.mock.lastCall?.[0] ?? "" }
}

const panel = () => screen.getByRole("complementary", { name: ROLE.panel.list })
const editor = (name: string) => screen.findByRole("region", { name })

// Ouvre la liste en cascade (le bouton « Actions autorisées »), puis la page demandée.
async function openPage(label: string) {
  fireEvent.click(
    await screen.findByRole("button", { name: ROLE.editor.actionsLabel })
  )
  const picker = await screen.findByRole("dialog")
  fireEvent.click(
    await within(picker).findByRole("button", { name: new RegExp(`^${label}`) })
  )
}

beforeEach(() => {
  vi.resetAllMocks()
  fetchCollection.mockResolvedValue(ROLES)
  fetchMembers.mockResolvedValue([
    { id: "e1", firstName: "Leon", lastName: "Bad" },
    { id: "e2", firstName: "Owen", lastName: "Carter" },
  ])
})

describe("la liste des rôles", () => {
  test("affiche les rôles par rang, avec leur type, leurs membres et leurs actions", async () => {
    renderPage()
    expect(await within(panel()).findByText("Manager")).toBeInTheDocument()
    const items = within(panel()).getAllByRole("listitem")
    expect(
      items.map(
        (item) =>
          within(item).getByText(/^(Admin|Patron|Manager|Agent)$/).textContent
      )
    ).toEqual(["Admin", "Patron", "Manager", "Agent"])
    expect(within(items[0]).getByText(ROLE.badge.system)).toBeInTheDocument()
    expect(within(items[1]).getByText(ROLE.badge.default)).toBeInTheDocument()
    expect(
      within(items[2]).getByText("2 membres · 2 actions")
    ).toBeInTheDocument()
    expect(
      within(items[3]).getByText("Aucun membre · 1 action")
    ).toBeInTheDocument()
    // Le rang affiché commence à 01.
    expect(within(items[0]).getByText("01")).toBeInTheDocument()
    // Un rôle que l'on ne peut pas modifier le dit (cadenas lisible par un lecteur d'écran).
    expect(within(items[0]).getByText(ROLE.panel.locked)).toBeInTheDocument()
    expect(within(items[2]).queryByText(ROLE.panel.locked)).toBeNull()
  })

  test("le premier rôle est affiché tant que l'URL n'en désigne pas un", async () => {
    renderPage()
    expect(await editor("Admin")).toBeInTheDocument()
  })

  test("`?role=` ouvre ce rôle, et choisir un autre rôle met l'URL à jour", async () => {
    const { lastUrl } = renderPage("?role=manager")
    expect(await editor("Manager")).toBeInTheDocument()

    fireEvent.click(within(panel()).getByRole("button", { name: /Agent/ }))
    expect(await editor("Agent")).toBeInTheDocument()
    expect(lastUrl()).toContain("role=agent")
  })

  test("un squelette au premier chargement, « Réessayer » si la liste échoue", async () => {
    fetchCollection.mockRejectedValueOnce(new Error("réseau"))
    renderPage()
    expect(await screen.findByRole("alert")).toBeInTheDocument()

    fetchCollection.mockResolvedValue(ROLES)
    fireEvent.click(screen.getByRole("button", { name: /réessayer/i }))
    expect(await within(panel()).findByText("Manager")).toBeInTheDocument()
  })

  test("sans `role:create`, pas de « Créer un rôle » ni de « Dupliquer »", async () => {
    renderPage("?role=manager", { ...ALL, canCreate: false })
    await editor("Manager")
    expect(
      screen.queryByRole("button", { name: ROLE.button.create })
    ).toBeNull()
    expect(
      screen.queryByRole("button", { name: ROLE.button.duplicate })
    ).toBeNull()
  })
})

describe("un rôle en lecture seule", () => {
  test("bannière du motif, pas de liste d'actions, récapitulatif complet", async () => {
    renderPage("?role=patron")
    const section = await editor("Patron")
    expect(within(section).getByText(ROLE.readOnly.title)).toBeInTheDocument()
    expect(
      within(section).getByText(new RegExp(ROLE.readOnly.rank))
    ).toBeInTheDocument()
    expect(
      within(section).queryByRole("button", { name: ROLE.editor.actionsLabel })
    ).toBeNull()
    expect(
      within(section).getByRole("region", { name: ROLE.editor.summaryTitle })
    ).toBeInTheDocument()
    // « Supprimer » n'est proposé que pour un rôle modifiable, et « Renommer » aussi.
    expect(
      within(section).queryByRole("button", { name: ROLE.button.delete })
    ).toBeNull()
    expect(
      within(section).queryByRole("button", { name: ROLE.button.rename })
    ).toBeNull()
  })

  test("un rôle personnalisé de rang supérieur dit pourquoi", async () => {
    fetchCollection.mockResolvedValue([
      ADMIN,
      role({ id: "chef", name: "Chef", editable: false }),
    ])
    renderPage("?role=chef")
    const section = await editor("Chef")
    expect(
      within(section).getByText(new RegExp(ROLE.readOnly.rank))
    ).toBeInTheDocument()
  })

  test("le rôle système dit qu'il reçoit tout, et ne propose ni suppression ni renommage", async () => {
    renderPage("?role=admin")
    const section = await editor("Admin")
    expect(
      within(section).getByText(new RegExp(ROLE.readOnly.system))
    ).toBeInTheDocument()
    expect(
      within(section).queryByRole("button", { name: ROLE.button.delete })
    ).toBeNull()
  })

  test("sans `role:update`, le motif est le droit manquant", async () => {
    renderPage("?role=manager", { ...ALL, canUpdate: false })
    const section = await editor("Manager")
    expect(
      within(section).getByText(new RegExp(ROLE.readOnly.noPermission))
    ).toBeInTheDocument()
  })
})

describe("un rôle par défaut de rang inférieur", () => {
  // Comme l'Employé du seed : `default`, sous le rôle de l'utilisateur, donc modifiable et supprimable.
  const EMPLOYEE = role({
    id: "employee",
    name: "Employé",
    level: 3,
    kind: "default",
    permissions: ["client:read"],
    memberCount: 0,
    editable: true,
  })

  test("se modifie et se supprime comme un rôle personnalisé, mais ne se renomme pas", async () => {
    fetchCollection.mockResolvedValue([ADMIN, PATRON, EMPLOYEE])
    renderPage("?role=employee")
    const section = await editor("Employé")
    expect(
      within(section).getByRole("button", { name: ROLE.editor.actionsLabel })
    ).toBeInTheDocument()
    expect(
      within(section).getByRole("button", { name: ROLE.button.delete })
    ).toBeInTheDocument()
    // Le seed retrouve les rôles par défaut par leur nom : le renommer le ferait recréer.
    expect(
      within(section).queryByRole("button", { name: ROLE.button.rename })
    ).toBeNull()
    expect(within(section).queryByText(ROLE.readOnly.title)).toBeNull()
  })
})

describe("modifier les actions d'un rôle", () => {
  test("« Contrôle total » prend la place de « Tout cocher » : il envoie `client:*`", async () => {
    update.mockResolvedValue({ ...AGENT, permissions: ["client:*"] })
    renderPage("?role=agent")
    await editor("Agent")
    await openPage("Clients")

    const picker = await screen.findByRole("dialog")
    expect(
      within(picker).queryByRole("button", { name: ROLE.picker.selectAll })
    ).toBeNull()

    const full = within(picker).getByRole("checkbox", {
      name: /Contrôle total/,
    })
    expect(within(full).getByText("client:*")).toBeInTheDocument()
    expect(full).toHaveAttribute("aria-checked", "false")
    fireEvent.click(full)

    // Toutes les actions de la page sont cochées, mais comprises dans le contrôle total.
    expect(full).toHaveAttribute("aria-checked", "true")
    for (const name of [/Voir/, /Ajouter/, /Modifier/, /Supprimer/]) {
      const row = within(picker).getByRole("checkbox", { name })
      expect(row).toHaveAttribute("aria-checked", "true")
      expect(row).toHaveAttribute("aria-disabled", "true")
      expect(within(row).getByText(ROLE.picker.included)).toBeInTheDocument()
    }

    fireEvent.keyDown(document.activeElement ?? document.body, {
      key: "Escape",
    })
    expect(await screen.findByText(`1 ${ROLE.publish.one}`)).toBeInTheDocument()
    expect(
      screen.getByText("Agent · Clients › Contrôle total ajouté")
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: ROLE.button.save }))
    // Le serveur reçoit `client:*` seul, sans les actions qu'il emporte.
    await waitFor(() =>
      expect(update).toHaveBeenCalledWith("agent", {
        permissions: ["client:*"],
      })
    )
  })

  test("cocher une action coche « Voir », la barre compte les modifications", async () => {
    renderPage("?role=agent")
    await editor("Agent")
    await openPage("Clients")

    fireEvent.click(await screen.findByRole("checkbox", { name: /Supprimer/ }))

    const voir = screen.getByRole("checkbox", { name: /Voir/ })
    expect(voir).toHaveAttribute("aria-checked", "true")
    // « Voir » est requis tant qu'une autre action de la page est cochée.
    expect(voir).toHaveAttribute("aria-disabled", "true")
    expect(within(voir).getByText(ROLE.picker.required)).toBeInTheDocument()

    fireEvent.keyDown(document.activeElement ?? document.body, {
      key: "Escape",
    })
    expect(await screen.findByText(`1 ${ROLE.publish.one}`)).toBeInTheDocument()
    expect(
      screen.getByText("Agent · Clients › Supprimer ajouté")
    ).toBeInTheDocument()
  })

  test("« Enregistrer le rôle » envoie la liste complète, puis la barre disparaît", async () => {
    update.mockResolvedValue(AGENT)
    renderPage("?role=agent")
    await editor("Agent")
    await openPage("Clients")
    fireEvent.click(await screen.findByRole("checkbox", { name: /Modifier/ }))
    fireEvent.keyDown(document.activeElement ?? document.body, {
      key: "Escape",
    })

    fireEvent.click(
      await screen.findByRole("button", { name: ROLE.button.save })
    )

    await waitFor(() =>
      expect(update).toHaveBeenCalledWith("agent", {
        permissions: ["client:read", "client:update"],
      })
    )
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({ title: ROLE.success.update })
    )
    await waitFor(() =>
      expect(
        screen.queryByRole("button", { name: ROLE.button.save })
      ).toBeNull()
    )
  })

  test("« Annuler les modifications » remet le rôle enregistré, sans appel", async () => {
    renderPage("?role=agent")
    await editor("Agent")
    await openPage("Clients")
    fireEvent.click(await screen.findByRole("checkbox", { name: /Modifier/ }))
    fireEvent.keyDown(document.activeElement ?? document.body, {
      key: "Escape",
    })

    fireEvent.click(
      await screen.findByRole("button", { name: ROLE.button.discard })
    )

    await waitFor(() =>
      expect(
        screen.queryByRole("button", { name: ROLE.button.save })
      ).toBeNull()
    )
    expect(update).not.toHaveBeenCalled()
  })

  test("un échec garde les modifications et le dit", async () => {
    update.mockRejectedValue(new Error("refus"))
    renderPage("?role=agent")
    await editor("Agent")
    await openPage("Clients")
    fireEvent.click(await screen.findByRole("checkbox", { name: /Modifier/ }))
    fireEvent.keyDown(document.activeElement ?? document.body, {
      key: "Escape",
    })

    fireEvent.click(
      await screen.findByRole("button", { name: ROLE.button.save })
    )

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        expect.objectContaining({ title: ROLE.error.update })
      )
    )
    expect(
      screen.getByRole("button", { name: ROLE.button.save })
    ).toBeInTheDocument()
  })

  test("une action que l'on ne possède pas ne se coche pas", async () => {
    renderPage("?role=agent", {
      ...ALL,
      grantable: ["client:read", "client:create"],
    })
    await editor("Agent")
    await openPage("Clients")

    const delete_ = await screen.findByRole("checkbox", { name: /Supprimer/ })
    expect(delete_).toHaveAttribute("aria-disabled", "true")
    fireEvent.click(delete_)
    expect(delete_).toHaveAttribute("aria-checked", "false")
  })

  test("la recherche trouve une action d'une page à l'autre", async () => {
    renderPage("?role=agent")
    await editor("Agent")
    fireEvent.click(
      await screen.findByRole("button", { name: ROLE.editor.actionsLabel })
    )
    fireEvent.change(await screen.findByRole("textbox"), {
      target: { value: "supprimer" },
    })
    expect(
      await screen.findByRole("checkbox", { name: /Supprimer.*Employés/ })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("checkbox", { name: /Supprimer.*Clients/ })
    ).toBeInTheDocument()
    expect(screen.queryByRole("checkbox", { name: /Voir/ })).toBeNull()
  })
})

describe("renommer un rôle", () => {
  test("le nouveau nom rejoint les modifications à enregistrer", async () => {
    update.mockResolvedValue(AGENT)
    renderPage("?role=agent")
    const section = await editor("Agent")
    fireEvent.click(
      within(section).getByRole("button", { name: ROLE.button.rename })
    )
    const input = within(section).getByRole("textbox", {
      name: ROLE.editor.renameLabel,
    })
    fireEvent.change(input, { target: { value: "Agent senior" } })
    fireEvent.keyDown(input, { key: "Enter" })

    fireEvent.click(
      await screen.findByRole("button", { name: ROLE.button.save })
    )
    await waitFor(() =>
      expect(update).toHaveBeenCalledWith("agent", { name: "Agent senior" })
    )
  })
})

describe("créer et dupliquer un rôle", () => {
  test("« Créer un rôle » place le nouveau rôle en bas par défaut et l'affiche", async () => {
    create.mockResolvedValue(
      role({
        id: "neg",
        name: "Négociateur",
        level: 4,
        permissions: [],
        memberCount: 0,
      })
    )
    const { lastUrl } = renderPage("?role=manager")
    await editor("Manager")

    fireEvent.click(screen.getByRole("button", { name: ROLE.button.create }))
    const dialog = await screen.findByRole("dialog")
    fireEvent.change(
      within(dialog).getByLabelText(new RegExp(ROLE.form.name)),
      {
        target: { value: "Négociateur" },
      }
    )
    fireEvent.click(
      within(dialog).getByRole("button", {
        name: ROLE.button.createAndConfigure,
      })
    )

    await waitFor(() =>
      expect(create).toHaveBeenCalledWith({
        name: "Négociateur",
        afterRoleId: "agent",
        copyFromRoleId: undefined,
      })
    )
    await waitFor(() => expect(lastUrl()).toContain("role=neg"))
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
  })

  test("le nom est obligatoire", async () => {
    renderPage("?role=manager")
    await editor("Manager")
    fireEvent.click(screen.getByRole("button", { name: ROLE.button.create }))
    const dialog = await screen.findByRole("dialog")
    fireEvent.click(
      within(dialog).getByRole("button", {
        name: ROLE.button.createAndConfigure,
      })
    )
    expect(
      await within(dialog).findByText("Saisissez le nom du rôle.")
    ).toBeInTheDocument()
    expect(create).not.toHaveBeenCalled()
  })

  test("« Dupliquer » préselectionne la copie et la place juste sous le rôle", async () => {
    create.mockResolvedValue(role({ id: "copy", name: "Manager 2" }))
    renderPage("?role=manager")
    const section = await editor("Manager")
    fireEvent.click(
      within(section).getByRole("button", { name: ROLE.button.duplicate })
    )

    const dialog = await screen.findByRole("dialog")
    expect(
      within(dialog).getByText(`${ROLE.form.duplicateTitle} « Manager »`)
    ).toBeInTheDocument()
    fireEvent.change(
      within(dialog).getByLabelText(new RegExp(ROLE.form.name)),
      {
        target: { value: "Manager 2" },
      }
    )
    fireEvent.click(
      within(dialog).getByRole("button", {
        name: ROLE.button.createAndConfigure,
      })
    )

    await waitFor(() =>
      expect(create).toHaveBeenCalledWith({
        name: "Manager 2",
        afterRoleId: "manager",
        copyFromRoleId: "manager",
      })
    )
  })

  test("un échec garde la fenêtre ouverte", async () => {
    create.mockRejectedValue(new Error("nom pris"))
    renderPage("?role=manager")
    await editor("Manager")
    fireEvent.click(screen.getByRole("button", { name: ROLE.button.create }))
    const dialog = await screen.findByRole("dialog")
    fireEvent.change(
      within(dialog).getByLabelText(new RegExp(ROLE.form.name)),
      {
        target: { value: "Manager" },
      }
    )
    fireEvent.click(
      within(dialog).getByRole("button", {
        name: ROLE.button.createAndConfigure,
      })
    )
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        expect.objectContaining({ title: ROLE.error.create })
      )
    )
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })
})

describe("supprimer un rôle", () => {
  test("sans `role:delete`, pas de bouton « Supprimer »", async () => {
    renderPage("?role=manager", { ...ALL, canDelete: false })
    const section = await editor("Manager")
    expect(
      within(section).queryByRole("button", { name: ROLE.button.delete })
    ).toBeNull()
  })

  test("un rôle qui a encore des membres les liste et ne se supprime pas", async () => {
    renderPage("?role=manager")
    const section = await editor("Manager")
    fireEvent.click(
      within(section).getByRole("button", { name: ROLE.button.delete })
    )

    const dialog = await screen.findByRole("alertdialog")
    expect(
      within(dialog).getByText("Supprimer le rôle « Manager » ?")
    ).toBeInTheDocument()
    expect(
      within(dialog).getByText(new RegExp(ROLE.dialog.deleteDescriptionMany))
    ).toBeInTheDocument()
    expect(await within(dialog).findByText("Leon Bad")).toBeInTheDocument()
    expect(within(dialog).getByText("Owen Carter")).toBeInTheDocument()
    // Plus de rôle d'accueil à choisir : on attribue d'abord un autre rôle à ces membres.
    expect(within(dialog).queryByRole("combobox")).toBeNull()
    const confirm = within(dialog).getByRole("button", {
      name: ROLE.button.deleteRole,
    })
    expect(confirm).toBeDisabled()
    fireEvent.click(confirm)
    expect(remove).not.toHaveBeenCalled()
  })

  test("un rôle sans membre se supprime", async () => {
    remove.mockResolvedValue(undefined)
    renderPage("?role=agent")
    const section = await editor("Agent")
    fireEvent.click(
      within(section).getByRole("button", { name: ROLE.button.delete })
    )

    const dialog = await screen.findByRole("alertdialog")
    expect(fetchMembers).not.toHaveBeenCalled()
    fireEvent.click(
      within(dialog).getByRole("button", { name: ROLE.button.deleteRole })
    )
    await waitFor(() => expect(remove).toHaveBeenCalledWith("agent"))
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith({ title: ROLE.success.delete })
    )
  })

  test("un refus du serveur (des membres attribués entre-temps) garde la fenêtre ouverte et relit la liste", async () => {
    remove.mockRejectedValue(new Error("Ce rôle a encore 1 membre."))
    renderPage("?role=agent")
    const section = await editor("Agent")
    fireEvent.click(
      within(section).getByRole("button", { name: ROLE.button.delete })
    )
    const dialog = await screen.findByRole("alertdialog")
    const reads = fetchCollection.mock.calls.length
    fireEvent.click(
      within(dialog).getByRole("button", { name: ROLE.button.deleteRole })
    )
    await waitFor(() =>
      expect(fetchCollection.mock.calls.length).toBeGreaterThan(reads)
    )
    expect(screen.getByRole("alertdialog")).toBeInTheDocument()
  })

  test("un échec garde la confirmation ouverte", async () => {
    remove.mockRejectedValue(new Error("refus"))
    renderPage("?role=agent")
    const section = await editor("Agent")
    fireEvent.click(
      within(section).getByRole("button", { name: ROLE.button.delete })
    )
    const dialog = await screen.findByRole("alertdialog")
    fireEvent.click(
      within(dialog).getByRole("button", { name: ROLE.button.deleteRole })
    )
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        expect.objectContaining({ title: ROLE.error.delete })
      )
    )
    expect(screen.getByRole("alertdialog")).toBeInTheDocument()
  })
})

describe("l'onglet Membres", () => {
  test("liste les membres du rôle, « Prénom Nom »", async () => {
    renderPage("?role=manager")
    const section = await editor("Manager")
    fireEvent.click(within(section).getByRole("tab", { name: /Membres/ }))
    expect(await within(section).findByText("Leon Bad")).toBeInTheDocument()
    expect(fetchMembers).toHaveBeenCalledWith("manager", expect.anything())
  })

  test("un rôle sans membre le dit", async () => {
    fetchMembers.mockResolvedValue([])
    renderPage("?role=agent")
    const section = await editor("Agent")
    fireEvent.click(within(section).getByRole("tab", { name: /Membres/ }))
    expect(
      await within(section).findByText(ROLE.members.empty)
    ).toBeInTheDocument()
  })
})
