// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import { BadRequest, Conflict } from "@/core/http/http-errors"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { AuditServicesImpl } from "@/features/audit/services"
import { ForbiddenError, ValidationError } from "@/lib/errors"

import { DatabaseReadRepositoriesImpl } from "../repositories/read"
import { DatabaseWriteRepositoriesImpl } from "../repositories/write"
import { DatabaseServicesImpl } from "../services"

vi.mock("@/features/accounts/services", () => ({
  AccountsServicesImpl: { requirePermission: vi.fn() },
}))
vi.mock("@/features/audit/services", () => ({
  AuditServicesImpl: { record: vi.fn() },
}))
vi.mock("../repositories/read", () => ({
  DatabaseReadRepositoriesImpl: {
    currentName: vi.fn(),
    countAccounts: vi.fn(),
  },
}))
vi.mock("../repositories/write", () => ({
  DatabaseWriteRepositoriesImpl: { truncate: vi.fn() },
}))

const accounts = vi.mocked(AccountsServicesImpl)
const audit = vi.mocked(AuditServicesImpl)
const read = vi.mocked(DatabaseReadRepositoriesImpl)
const write = vi.mocked(DatabaseWriteRepositoriesImpl)

const DATABASE = "dynasty_immo_db"

const outcome = {
  truncated: ["audit_logs", "clients", "transactions"],
  kept: { accounts: 2, employees: 2, properties: 0 },
  removed: { accounts: 16, employees: 49, medias: 120 },
}

function actAs(
  role: { kind: string } | null,
  employeeId: string | null = "actor-employee"
) {
  accounts.requirePermission.mockResolvedValue({
    id: "actor-user",
    name: "Dominic Weston",
    email: "dominic@dynasty8.us",
    employeeId,
    role,
  } as never)
}

beforeEach(() => {
  vi.resetAllMocks()
  actAs({ kind: "system" })
  read.currentName.mockResolvedValue(DATABASE)
  read.countAccounts.mockResolvedValue({ system: 2, total: 18 })
  write.truncate.mockResolvedValue(outcome)
})

describe("describe : ce qu'un vidage ferait", () => {
  test("exige `database:read`, avant de lire quoi que ce soit", async () => {
    accounts.requirePermission.mockRejectedValue(
      new ForbiddenError("database:read")
    )

    await expect(DatabaseServicesImpl.describe()).rejects.toBeInstanceOf(
      ForbiddenError
    )

    expect(accounts.requirePermission).toHaveBeenCalledWith("database:read")
    expect(read.currentName).not.toHaveBeenCalled()
  })

  test("rend le nom de la base, les comptes système (conservés) et les autres (supprimés)", async () => {
    expect(await DatabaseServicesImpl.describe()).toEqual({
      name: DATABASE,
      systemAccounts: 2,
      otherAccounts: 16,
    })
  })
})

describe("clear : droit et confirmation", () => {
  test("exige `database:truncate` avant de lire ou d'écrire quoi que ce soit", async () => {
    accounts.requirePermission.mockRejectedValue(
      new ForbiddenError("database:truncate")
    )

    await expect(
      DatabaseServicesImpl.clear({ confirm: DATABASE })
    ).rejects.toBeInstanceOf(ForbiddenError)

    expect(accounts.requirePermission).toHaveBeenCalledWith("database:truncate")
    expect(read.currentName).not.toHaveBeenCalled()
    expect(write.truncate).not.toHaveBeenCalled()
    expect(audit.record).not.toHaveBeenCalled()
  })

  test.each([
    ["sans confirmation", {}],
    ["une confirmation vide", { confirm: "  " }],
  ])("%s : refusé (400), rien n'est vidé", async (_label, body) => {
    await expect(
      DatabaseServicesImpl.clear(body as never)
    ).rejects.toBeInstanceOf(ValidationError)
    expect(write.truncate).not.toHaveBeenCalled()
  })

  test("une confirmation qui n'est pas le nom de la base est refusée, et dit quelle base est connectée", async () => {
    const attempt = DatabaseServicesImpl.clear({ confirm: "burger-shot-db" })

    await expect(attempt).rejects.toBeInstanceOf(BadRequest)
    await expect(attempt).rejects.toThrow(/dynasty_immo_db/)
    expect(write.truncate).not.toHaveBeenCalled()
    expect(audit.record).not.toHaveBeenCalled()
  })

  test("la casse compte : un autre nom de base n'est pas la bonne", async () => {
    await expect(
      DatabaseServicesImpl.clear({ confirm: DATABASE.toUpperCase() })
    ).rejects.toBeInstanceOf(BadRequest)
    expect(write.truncate).not.toHaveBeenCalled()
  })

  test("les espaces autour de la confirmation sont ignorés", async () => {
    await DatabaseServicesImpl.clear({ confirm: `  ${DATABASE} ` })
    expect(write.truncate).toHaveBeenCalledTimes(1)
  })
})

describe("clear : le vidage", () => {
  test("vide la base une seule fois et rend ce qui est parti et ce qui reste", async () => {
    const result = await DatabaseServicesImpl.clear({ confirm: DATABASE })

    expect(write.truncate).toHaveBeenCalledTimes(1)
    // Le mode « tout » : le catalogue part avec le reste.
    expect(write.truncate).toHaveBeenCalledWith("all")
    expect(result).toEqual({ database: DATABASE, scope: "all", ...outcome })
  })

  test("aucun compte système : conflit, rien n'est écrit au journal", async () => {
    write.truncate.mockResolvedValue(null)

    await expect(
      DatabaseServicesImpl.clear({ confirm: DATABASE })
    ).rejects.toBeInstanceOf(Conflict)
    expect(audit.record).not.toHaveBeenCalled()
  })

  test("une panne du vidage se propage et n'écrit rien au journal", async () => {
    write.truncate.mockRejectedValue(new Error("base indisponible"))

    await expect(
      DatabaseServicesImpl.clear({ confirm: DATABASE })
    ).rejects.toThrow("base indisponible")
    expect(audit.record).not.toHaveBeenCalled()
  })
})

describe("clear : le journal repart avec la ligne du vidage", () => {
  const written = () => audit.record.mock.calls[0]?.[0]

  test("rôle système : sa fiche survit, elle est l'auteur ; le contexte dit la base, l'acteur et ce qui est parti", async () => {
    await DatabaseServicesImpl.clear({ confirm: DATABASE })

    expect(audit.record).toHaveBeenCalledTimes(1)
    expect(written()).toEqual({
      authorId: "actor-employee",
      action: "database.truncated",
      targetLabel: DATABASE,
      searchTerms: [DATABASE],
      data: {
        context: {
          database: DATABASE,
          scope: "all",
          actor: "Dominic Weston",
          removedAccounts: 16,
          removedEmployees: 49,
          removedMedias: 120,
          keptAccounts: 2,
          keptProperties: 0,
        },
      },
    })
  })

  test("un autre rôle (qui a la permission) perd sa fiche avec les autres : pas d'auteur, son nom reste dans le contexte", async () => {
    actAs({ kind: "default" })

    await DatabaseServicesImpl.clear({ confirm: DATABASE })

    expect(written()).toMatchObject({
      authorId: null,
      data: { context: { actor: "Dominic Weston" } },
    })
  })

  test("un compte système sans fiche employé : pas d'auteur", async () => {
    actAs({ kind: "system" }, null)

    await DatabaseServicesImpl.clear({ confirm: DATABASE })

    expect(written()).toMatchObject({ authorId: null })
  })

  test("un compte sans rôle n'a pas de fiche conservée", async () => {
    actAs(null)

    await DatabaseServicesImpl.clear({ confirm: DATABASE })

    expect(written()).toMatchObject({ authorId: null })
  })
})

describe("clearKeepingCatalog : vider en gardant le catalogue", () => {
  const catalogOutcome = {
    truncated: ["audit_logs", "clients", "transactions"],
    kept: { accounts: 2, employees: 2, properties: 111 },
    removed: { accounts: 16, employees: 49, medias: 72 },
  }

  beforeEach(() => {
    write.truncate.mockResolvedValue(catalogOutcome)
  })

  test("exige `database:truncate`, comme `clear`, avant de lire ou d'écrire quoi que ce soit", async () => {
    accounts.requirePermission.mockRejectedValue(
      new ForbiddenError("database:truncate")
    )

    await expect(
      DatabaseServicesImpl.clearKeepingCatalog({ confirm: DATABASE })
    ).rejects.toBeInstanceOf(ForbiddenError)

    expect(accounts.requirePermission).toHaveBeenCalledWith("database:truncate")
    expect(read.currentName).not.toHaveBeenCalled()
    expect(write.truncate).not.toHaveBeenCalled()
  })

  test("la même confirmation : le nom de la base, sinon refus qui dit laquelle", async () => {
    const attempt = DatabaseServicesImpl.clearKeepingCatalog({
      confirm: "burger-shot-db",
    })

    await expect(attempt).rejects.toBeInstanceOf(BadRequest)
    await expect(attempt).rejects.toThrow(/dynasty_immo_db/)
    expect(write.truncate).not.toHaveBeenCalled()
    expect(audit.record).not.toHaveBeenCalled()
  })

  test("vide en mode « catalog » (les biens restent) et rend le bilan avec le mode et les biens conservés", async () => {
    const result = await DatabaseServicesImpl.clearKeepingCatalog({
      confirm: DATABASE,
    })

    expect(write.truncate).toHaveBeenCalledTimes(1)
    expect(write.truncate).toHaveBeenCalledWith("catalog")
    expect(result).toEqual({
      database: DATABASE,
      scope: "catalog",
      ...catalogOutcome,
    })
  })

  test("`clear` et `clearKeepingCatalog` ne vident pas de la même façon : chacune passe son mode", async () => {
    await DatabaseServicesImpl.clear({ confirm: DATABASE })
    await DatabaseServicesImpl.clearKeepingCatalog({ confirm: DATABASE })

    expect(write.truncate.mock.calls.map(([scope]) => scope)).toEqual([
      "all",
      "catalog",
    ])
  })

  test("le journal repart avec la ligne du vidage : le mode et les biens conservés sont dans le contexte", async () => {
    await DatabaseServicesImpl.clearKeepingCatalog({ confirm: DATABASE })

    expect(audit.record).toHaveBeenCalledTimes(1)
    expect(audit.record.mock.calls[0][0]).toMatchObject({
      authorId: "actor-employee",
      action: "database.truncated",
      targetLabel: DATABASE,
      data: {
        context: {
          scope: "catalog",
          keptProperties: 111,
          removedMedias: 72,
        },
      },
    })
  })

  test("aucun compte système : conflit, rien n'est écrit au journal", async () => {
    write.truncate.mockResolvedValue(null)

    await expect(
      DatabaseServicesImpl.clearKeepingCatalog({ confirm: DATABASE })
    ).rejects.toBeInstanceOf(Conflict)
    expect(audit.record).not.toHaveBeenCalled()
  })

  test("un autre rôle qui a la permission perd sa fiche : pas d'auteur", async () => {
    actAs({ kind: "default" })

    await DatabaseServicesImpl.clearKeepingCatalog({ confirm: DATABASE })

    expect(audit.record.mock.calls[0][0]).toMatchObject({ authorId: null })
  })
})
