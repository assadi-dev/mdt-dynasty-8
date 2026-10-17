// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import { NotFound } from "@/core/http/http-errors"
import type { EmployeesSqlInfer } from "@/db/schemas"
import type { CurrentUser } from "@/features/accounts/dto/schema"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { UnauthenticatedError, ValidationError } from "@/lib/errors"

import { EmployeesReadRepositoriesImpl } from "../repositories/read"
import { EmployeesWriteRepositoriesImpl } from "../repositories/write"
import { EmployeesServicesImpl } from "../services"

vi.mock("@/features/accounts/services", () => ({
  AccountsServicesImpl: { requireUser: vi.fn() },
}))
vi.mock("../repositories/read", () => ({
  EmployeesReadRepositoriesImpl: {
    findByUserId: vi.fn(),
    findSectors: vi.fn(),
  },
}))
vi.mock("../repositories/write", () => ({
  EmployeesWriteRepositoriesImpl: { updateProfile: vi.fn() },
}))

const accounts = vi.mocked(AccountsServicesImpl)
const read = vi.mocked(EmployeesReadRepositoriesImpl)
const write = vi.mocked(EmployeesWriteRepositoriesImpl)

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

const row: EmployeesSqlInfer = {
  id: "employee-id",
  userId: "user-id",
  firstName: "Weston",
  lastName: "Dominic",
  gender: "male",
  birthDate: "1994-04-12",
  phone: "555-0142",
  iban: "FR7630006000011234567890189",
  matricule: "D8-0001",
  photoId: null,
  createdAt: new Date("2025-03-14T10:00:00Z"),
  updatedAt: new Date("2026-09-28T09:00:00Z"),
  deletedAt: null,
}

const dto = {
  firstName: "Wes",
  lastName: "Dominic-Smith",
  birthDate: "",
  phone: "555-0199",
}

beforeEach(() => {
  vi.resetAllMocks()
  accounts.requireUser.mockResolvedValue(user)
  read.findByUserId.mockResolvedValue(row)
  read.findSectors.mockResolvedValue(["Del Perro", "Vinewood"])
})

describe("getMyProfile", () => {
  test("UnauthenticatedError sans session : aucune lecture", async () => {
    accounts.requireUser.mockRejectedValue(new UnauthenticatedError())
    await expect(EmployeesServicesImpl.getMyProfile()).rejects.toBeInstanceOf(
      UnauthenticatedError
    )
    expect(read.findByUserId).not.toHaveBeenCalled()
  })

  test("NotFound si le compte n'a pas de fiche", async () => {
    read.findByUserId.mockResolvedValue(null)
    await expect(EmployeesServicesImpl.getMyProfile()).rejects.toBeInstanceOf(
      NotFound
    )
  })

  test("renvoie la fiche du compte connecté, avec ses secteurs", async () => {
    expect(await EmployeesServicesImpl.getMyProfile()).toEqual({
      firstName: "Weston",
      lastName: "Dominic",
      gender: "male",
      birthDate: "1994-04-12",
      phone: "555-0142",
      position: "Patron",
      matricule: "D8-0001",
      sectors: ["Del Perro", "Vinewood"],
      updatedAt: row.updatedAt,
    })
    expect(read.findByUserId).toHaveBeenCalledWith("user-id")
    expect(read.findSectors).toHaveBeenCalledWith("employee-id")
  })

  test("le poste est le rôle du compte ; sans rôle, null", async () => {
    accounts.requireUser.mockResolvedValue({ ...user, role: null })
    expect((await EmployeesServicesImpl.getMyProfile()).position).toBeNull()
  })

  test("les champs absents en base reviennent vides, sans null", async () => {
    read.findByUserId.mockResolvedValue({
      ...row,
      birthDate: null,
      phone: null,
      gender: null,
    })
    read.findSectors.mockResolvedValue([])
    expect(await EmployeesServicesImpl.getMyProfile()).toMatchObject({
      birthDate: "",
      phone: "",
      gender: null,
      sectors: [],
    })
  })

  test("n'expose pas l'IBAN", async () => {
    expect(await EmployeesServicesImpl.getMyProfile()).not.toHaveProperty(
      "iban"
    )
  })
})

describe("updateMyProfile", () => {
  test("ValidationError pour une entrée invalide : rien n'est lu ni écrit", async () => {
    await expect(
      EmployeesServicesImpl.updateMyProfile({ ...dto, phone: "" })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(accounts.requireUser).not.toHaveBeenCalled()
    expect(write.updateProfile).not.toHaveBeenCalled()
  })

  test("UnauthenticatedError sans session", async () => {
    accounts.requireUser.mockRejectedValue(new UnauthenticatedError())
    await expect(
      EmployeesServicesImpl.updateMyProfile(dto)
    ).rejects.toBeInstanceOf(UnauthenticatedError)
    expect(write.updateProfile).not.toHaveBeenCalled()
  })

  test("NotFound si le compte n'a pas de fiche", async () => {
    read.findByUserId.mockResolvedValue(null)
    await expect(
      EmployeesServicesImpl.updateMyProfile(dto)
    ).rejects.toBeInstanceOf(NotFound)
    expect(write.updateProfile).not.toHaveBeenCalled()
  })

  test("n'écrit que les champs modifiables, sur la fiche du compte connecté", async () => {
    await EmployeesServicesImpl.updateMyProfile(dto)
    expect(write.updateProfile).toHaveBeenCalledWith("employee-id", {
      firstName: "Wes",
      lastName: "Dominic-Smith",
      birthDate: null,
      phone: "555-0199",
    })
  })

  test("garde la date de naissance renseignée", async () => {
    await EmployeesServicesImpl.updateMyProfile({
      ...dto,
      birthDate: "1994-04-12",
    })
    expect(write.updateProfile).toHaveBeenCalledWith(
      "employee-id",
      expect.objectContaining({ birthDate: "1994-04-12" })
    )
  })

  test("ignore matricule, poste et secteurs envoyés en trop", async () => {
    await EmployeesServicesImpl.updateMyProfile({
      ...dto,
      // @ts-expect-error — champs hors DTO, ignorés par le schéma.
      matricule: "D8-9999",
      sectors: ["Autre"],
    })
    expect(write.updateProfile).toHaveBeenCalledWith("employee-id", {
      firstName: "Wes",
      lastName: "Dominic-Smith",
      birthDate: null,
      phone: "555-0199",
    })
  })

  test("relit la fiche après l'écriture et la renvoie", async () => {
    const updated = { ...row, firstName: "Wes", updatedAt: new Date() }
    read.findByUserId.mockResolvedValueOnce(row).mockResolvedValueOnce(updated)
    const profile = await EmployeesServicesImpl.updateMyProfile(dto)
    expect(profile.firstName).toBe("Wes")
    expect(profile.updatedAt).toBe(updated.updatedAt)
  })
})
