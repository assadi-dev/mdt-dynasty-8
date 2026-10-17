// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import { AccountsServicesImpl } from "@/features/accounts/services"
import type { CurrentUser } from "@/features/accounts/dto/schema"
import { UnauthenticatedError, ValidationError } from "@/lib/errors"

import { EmployeeProfileMock } from "../mocks/profile"
import { EmployeesServicesImpl } from "../services"

vi.mock("@/features/accounts/services", () => ({
  AccountsServicesImpl: { requireUser: vi.fn() },
}))

const accounts = vi.mocked(AccountsServicesImpl)

const user: CurrentUser = {
  id: "user-id",
  name: "Weston Dominic",
  email: "dominic.weston@dynasty8.us",
  role: {
    id: "patron",
    name: "Patron",
    rank: 2,
    kind: "default",
    permissions: [],
  },
}

const dto = {
  firstName: "Weston",
  lastName: "Dominic-Smith",
  birthDate: "",
  phone: "555-0199",
}

beforeEach(() => {
  vi.resetAllMocks()
  EmployeeProfileMock.reset()
  accounts.requireUser.mockResolvedValue(user)
})

describe("getMyProfile", () => {
  test("UnauthenticatedError sans session", async () => {
    accounts.requireUser.mockRejectedValue(new UnauthenticatedError())
    await expect(EmployeesServicesImpl.getMyProfile()).rejects.toBeInstanceOf(
      UnauthenticatedError
    )
  })

  test("part du nom du compte et prend le rôle pour poste", async () => {
    const profile = await EmployeesServicesImpl.getMyProfile()
    expect(profile).toMatchObject({
      firstName: "Weston",
      lastName: "Dominic",
      position: "Patron",
    })
  })

  test("un nom en un seul mot laisse le nom de famille vide ; sans rôle, pas de poste", async () => {
    accounts.requireUser.mockResolvedValue({
      ...user,
      name: "Cher",
      role: null,
    })
    const profile = await EmployeesServicesImpl.getMyProfile()
    expect(profile).toMatchObject({
      firstName: "Cher",
      lastName: "",
      position: null,
    })
  })
})

describe("updateMyProfile", () => {
  test("ValidationError pour une entrée invalide : rien n'est enregistré", async () => {
    await expect(
      EmployeesServicesImpl.updateMyProfile({ ...dto, phone: "" })
    ).rejects.toBeInstanceOf(ValidationError)
    expect((await EmployeesServicesImpl.getMyProfile()).phone).toBe("555-0142")
  })

  test("UnauthenticatedError sans session", async () => {
    accounts.requireUser.mockRejectedValue(new UnauthenticatedError())
    await expect(
      EmployeesServicesImpl.updateMyProfile(dto)
    ).rejects.toBeInstanceOf(UnauthenticatedError)
  })

  test("enregistre les champs modifiables et les relit ensuite", async () => {
    const updated = await EmployeesServicesImpl.updateMyProfile(dto)
    expect(updated).toMatchObject(dto)
    expect(await EmployeesServicesImpl.getMyProfile()).toMatchObject(dto)
  })

  test("le matricule et le poste ne se modifient pas", async () => {
    const before = await EmployeesServicesImpl.getMyProfile()
    const updated = await EmployeesServicesImpl.updateMyProfile({
      ...dto,
      // @ts-expect-error — champs hors DTO, ignorés par le schéma.
      matricule: "D8-9999",
      position: "Admin",
    })
    expect(updated.matricule).toBe(before.matricule)
    expect(updated.position).toBe("Patron")
  })

  test("les fiches sont séparées par compte", async () => {
    await EmployeesServicesImpl.updateMyProfile(dto)
    accounts.requireUser.mockResolvedValue({
      ...user,
      id: "autre",
      name: "Lamar Davis",
    })
    expect(await EmployeesServicesImpl.getMyProfile()).toMatchObject({
      firstName: "Lamar",
      phone: "555-0142",
    })
  })
})
