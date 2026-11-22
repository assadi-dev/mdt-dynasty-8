// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import { NotFound } from "@/core/http/http-errors"
import type { EmployeesSqlInfer } from "@/db/schemas"
import type { CurrentUser } from "@/features/accounts/dto/schema"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { StorageServicesImpl } from "@/features/storage/services"
import { UnauthenticatedError, ValidationError } from "@/lib/errors"

import { EmployeesReadRepositoriesImpl } from "../repositories/read"
import { EmployeesWriteRepositoriesImpl } from "../repositories/write"
import { EmployeesServicesImpl } from "../services"

// Le journal d'audit : l'écriture est une simulation (aucune base ici).
vi.mock("@/features/audit/services", async () => {
  const diff = await vi.importActual<
    typeof import("@/features/audit/entities/audit-diff")
  >("@/features/audit/entities/audit-diff")
  return {
    AuditServicesImpl: {
      record: vi.fn(),
      recordMany: vi.fn(),
      changes: diff.auditChanges,
      values: diff.auditValues,
    },
  }
})
vi.mock("@/features/accounts/services", () => ({
  AccountsServicesImpl: { requireUser: vi.fn(), syncMyAccountName: vi.fn() },
}))
vi.mock("../repositories/read", () => ({
  EmployeesReadRepositoriesImpl: {
    findByUserId: vi.fn(),
    findById: vi.fn(),
    findSectors: vi.fn(),
  },
}))
vi.mock("../repositories/write", () => ({
  EmployeesWriteRepositoriesImpl: { updateProfile: vi.fn() },
}))
// Dépendances de la gestion des employés (`management.test.ts`), sans objet ici : on les isole
// pour qu'elles ne chargent ni la base, ni S3, ni Better Auth.
vi.mock("@/lib/auth", () => ({ auth: { $context: Promise.resolve({}) } }))
vi.mock("@/features/medias/services", () => ({ MediasServicesImpl: {} }))
vi.mock("@/features/storage/services", () => ({
  StorageServicesImpl: { presign: vi.fn() },
}))
vi.mock("@/features/zones/services", () => ({ ZonesServicesImpl: {} }))
vi.mock("@/features/roles/repositories/read", () => ({
  RolesReadRepositoriesImpl: {},
}))
vi.mock("@/features/roles/repositories/write", () => ({
  RolesWriteRepositoriesImpl: {},
}))

const accounts = vi.mocked(AccountsServicesImpl)
const storage = vi.mocked(StorageServicesImpl)
const read = vi.mocked(EmployeesReadRepositoriesImpl)
const write = vi.mocked(EmployeesWriteRepositoriesImpl)

const user: CurrentUser = {
  id: "user-id",
  name: "Weston Dominic",
  email: "dominic.weston@dynasty8.us",
  employeeId: "employee-id",
  role: {
    id: "patron",
    name: "Patron",
    level: 2,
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
      grade: "Patron",
      iban: "FR7630006000011234567890189",
      sectors: ["Del Perro", "Vinewood"],
      updatedAt: row.updatedAt,
    })
    expect(read.findByUserId).toHaveBeenCalledWith("user-id")
    expect(read.findSectors).toHaveBeenCalledWith("employee-id")
  })

  test("le grade est le nom du rôle du compte ; sans rôle, une chaîne vide (jamais null)", async () => {
    expect((await EmployeesServicesImpl.getMyProfile()).grade).toBe("Patron")

    accounts.requireUser.mockResolvedValue({ ...user, role: null })
    const profile = await EmployeesServicesImpl.getMyProfile()
    expect(profile.grade).toBe("")
    expect(typeof profile.grade).toBe("string")
  })

  test("les champs facultatifs absents en base reviennent vides, sans null ; le genre est toujours là", async () => {
    read.findByUserId.mockResolvedValue({
      ...row,
      birthDate: null,
      phone: null,
      gender: "female",
    })
    read.findSectors.mockResolvedValue([])
    expect(await EmployeesServicesImpl.getMyProfile()).toMatchObject({
      birthDate: "",
      phone: "",
      gender: "female",
      sectors: [],
    })
  })

  test("l'IBAN revient vide quand il n'est pas renseigné", async () => {
    read.findByUserId.mockResolvedValue({ ...row, iban: null })
    expect((await EmployeesServicesImpl.getMyProfile()).iban).toBe("")
  })
})

describe("getMyPhotoUrl", () => {
  const withPhoto = {
    employee: { ...row, photoId: "media-1" },
    photoKey: "photos/employees/1760875200000.jpg",
    account: null,
  }

  test("UnauthenticatedError sans session", async () => {
    accounts.requireUser.mockRejectedValue(new UnauthenticatedError())
    await expect(EmployeesServicesImpl.getMyPhotoUrl()).rejects.toBeInstanceOf(
      UnauthenticatedError
    )
  })

  test("rend l'adresse stable de la photo de la fiche (servie sous session), sans rien signer", async () => {
    read.findById.mockResolvedValue(withPhoto)
    expect(await EmployeesServicesImpl.getMyPhotoUrl()).toBe(
      "/api/v1/media?key=photos%2Femployees%2F1760875200000.jpg"
    )
    expect(read.findById).toHaveBeenCalledWith("employee-id")
    // Une adresse signée expirerait en une heure : l'avatar du shell reste affiché tant que la page est ouverte.
    expect(storage.presign).not.toHaveBeenCalled()
  })

  test("`photoId` vide : null, les initiales s'affichent", async () => {
    read.findById.mockResolvedValue({
      employee: { ...row, photoId: null },
      photoKey: null,
      account: null,
    })
    expect(await EmployeesServicesImpl.getMyPhotoUrl()).toBeNull()
  })

  test("`photoId` renseigné mais média supprimé (clé absente) : null", async () => {
    read.findById.mockResolvedValue({ ...withPhoto, photoKey: null })
    expect(await EmployeesServicesImpl.getMyPhotoUrl()).toBeNull()
  })

  test("null pour un compte sans fiche, sans interroger la base", async () => {
    accounts.requireUser.mockResolvedValue({ ...user, employeeId: null })
    expect(await EmployeesServicesImpl.getMyPhotoUrl()).toBeNull()
    expect(read.findById).not.toHaveBeenCalled()
  })

  test("une fiche introuvable : null, pas d'erreur", async () => {
    read.findById.mockResolvedValue(null)
    expect(await EmployeesServicesImpl.getMyPhotoUrl()).toBeNull()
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

  test("ignore IBAN, grade et secteurs envoyés en trop", async () => {
    await EmployeesServicesImpl.updateMyProfile({
      ...dto,
      // @ts-expect-error — champs hors DTO, ignorés par le schéma.
      iban: "FR0000000000000000000000000",
      sectors: ["Autre"],
    })
    expect(write.updateProfile).toHaveBeenCalledWith("employee-id", {
      firstName: "Wes",
      lastName: "Dominic-Smith",
      birthDate: null,
      phone: "555-0199",
    })
  })

  test("synchronise le nom du compte (session Better Auth) après avoir écrit la fiche", async () => {
    await EmployeesServicesImpl.updateMyProfile(dto)
    expect(accounts.syncMyAccountName).toHaveBeenCalledWith({
      firstName: "Wes",
      lastName: "Dominic-Smith",
    })
    expect(write.updateProfile.mock.invocationCallOrder[0]).toBeLessThan(
      accounts.syncMyAccountName.mock.invocationCallOrder[0]
    )
  })

  test("ne touche pas au compte si la fiche n'a pas été mise à jour", async () => {
    await expect(
      EmployeesServicesImpl.updateMyProfile({ ...dto, phone: "" })
    ).rejects.toBeInstanceOf(ValidationError)
    read.findByUserId.mockResolvedValue(null)
    await expect(
      EmployeesServicesImpl.updateMyProfile(dto)
    ).rejects.toBeInstanceOf(NotFound)
    write.updateProfile.mockRejectedValueOnce(new Error("base injoignable"))
    read.findByUserId.mockResolvedValue(row)
    await expect(EmployeesServicesImpl.updateMyProfile(dto)).rejects.toThrow(
      "base injoignable"
    )
    expect(accounts.syncMyAccountName).not.toHaveBeenCalled()
  })

  test("un échec de la synchronisation remonte (rien n'est avalé)", async () => {
    accounts.syncMyAccountName.mockRejectedValue(new Error("base injoignable"))
    await expect(EmployeesServicesImpl.updateMyProfile(dto)).rejects.toThrow(
      "base injoignable"
    )
  })

  test("getMyProfile ne synchronise rien", async () => {
    await EmployeesServicesImpl.getMyProfile()
    expect(accounts.syncMyAccountName).not.toHaveBeenCalled()
  })

  test("relit la fiche après l'écriture et la renvoie", async () => {
    const updated = { ...row, firstName: "Wes", updatedAt: new Date() }
    read.findByUserId.mockResolvedValueOnce(row).mockResolvedValueOnce(updated)
    const profile = await EmployeesServicesImpl.updateMyProfile(dto)
    expect(profile.firstName).toBe("Wes")
    expect(profile.updatedAt).toBe(updated.updatedAt)
  })
})
