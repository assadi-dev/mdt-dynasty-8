// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import type { CurrentUser } from "@/features/accounts/dto/schema"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { EmployeesServicesImpl } from "@/features/employees/services"
import { redirectNoAuth } from "@/lib/redirection"

vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => undefined }),
}))
vi.mock("@/lib/redirection", () => ({ redirectNoAuth: vi.fn() }))
vi.mock("@/features/accounts/services", () => ({
  AccountsServicesImpl: { getCurrentUser: vi.fn() },
}))
vi.mock("@/features/employees/services", () => ({
  EmployeesServicesImpl: { getMyPhotoUrl: vi.fn() },
}))
vi.mock(
  "@/components/shared/DashboardLayout/components/dashboard-shell",
  () => ({
    DashboardShell: () => null,
  })
)

import DashboardLayout, { generateMetadata } from "../layout"

const accounts = vi.mocked(AccountsServicesImpl)
const employees = vi.mocked(EmployeesServicesImpl)

const PHOTO = "/api/v1/media?key=photos%2Femployees%2F1760875200000.jpg"

const user: CurrentUser = {
  id: "user-id",
  name: "Dominic Weston",
  email: "dominic.weston@dynasty8.us",
  employeeId: "employee-id",
  role: {
    id: "role-id",
    name: "Agent",
    level: 3,
    kind: "custom",
    permissions: ["client:read"],
  },
}

// Le layout est un composant serveur asynchrone : on lit les props qu'il donne au shell.
async function shellUser() {
  const element = await DashboardLayout({ children: null })
  return (element.props as { user: Record<string, unknown> }).user
}

beforeEach(() => {
  vi.resetAllMocks()
  accounts.getCurrentUser.mockResolvedValue(user)
})

describe("layout du back-office : l'avatar de la sidebar", () => {
  test("contrôle la session avant tout", async () => {
    employees.getMyPhotoUrl.mockResolvedValue(null)
    await shellUser()
    expect(redirectNoAuth).toHaveBeenCalledTimes(1)
  })

  test("la photo de la fiche (`photoId` renseigné) part au shell, avec le nom et le rôle", async () => {
    employees.getMyPhotoUrl.mockResolvedValue(PHOTO)
    expect(await shellUser()).toMatchObject({
      name: "Dominic Weston",
      email: "dominic.weston@dynasty8.us",
      roleName: "Agent",
      photoUrl: PHOTO,
    })
  })

  test("sans photo : `photoUrl` est null, l'avatar affiche les initiales", async () => {
    employees.getMyPhotoUrl.mockResolvedValue(null)
    expect((await shellUser()).photoUrl).toBeNull()
  })

  test("`user.image` n'est pas lu : le shell n'en reçoit aucune image", async () => {
    employees.getMyPhotoUrl.mockResolvedValue(null)
    const withStaleImage = { ...user, image: "/api/v1/media?key=vieux" }
    accounts.getCurrentUser.mockResolvedValue(withStaleImage as CurrentUser)
    const props = await shellUser()
    expect(props.photoUrl).toBeNull()
    expect(props).not.toHaveProperty("image")
  })

  test("compte suspendu ou archivé (`currentUser` nul) : aucune lecture de photo, le shell s'affiche sans nom", async () => {
    accounts.getCurrentUser.mockResolvedValue(null)
    expect(await shellUser()).toMatchObject({
      name: "",
      email: "",
      roleName: null,
      photoUrl: null,
    })
    expect(employees.getMyPhotoUrl).not.toHaveBeenCalled()
  })
})

describe("layout du back-office : indexation", () => {
  test("aucune page connectée n'est indexée ni suivie par les moteurs", () => {
    expect(generateMetadata().robots).toEqual({ index: false, follow: false })
  })
})
