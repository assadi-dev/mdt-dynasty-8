// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import { NotFound } from "@/core/http/http-errors"
import type { Employee } from "@/features/employees/dto/schema"
import { EmployeesServicesImpl } from "@/features/employees/services"
import { ForbiddenError } from "@/lib/errors"

import { registerGetEmployeeTool } from "../tools/get-employee"
import { registerListEmployeesTool } from "../tools/list-employees"
import { declaredTool, jsonOf } from "./declared-tool"

vi.mock("@/features/employees/services", () => ({
  EmployeesServicesImpl: { collections: vi.fn(), getById: vi.fn() },
}))

const employees = vi.mocked(EmployeesServicesImpl)

const date = new Date("2026-11-01T10:00:00.000Z")

const employee: Employee = {
  id: "e1",
  firstName: "Dominic",
  lastName: "Weston",
  gender: "male",
  birthDate: "1990-04-12",
  phone: "555-1728",
  iban: "WESTON",
  sectors: ["Los Santos"],
  zones: [{ id: "z1", name: "Nord" }],
  photoId: "m1",
  photoUrl: "https://s3.test/photo.jpg?X-Amz-Signature=secret",
  account: {
    id: "u1",
    email: "dominic.weston@dynasty8.us",
    suspended: false,
    role: { id: "r1", name: "Patron", level: 1, kind: "default" },
  },
  createdAt: date,
  updatedAt: date,
}

beforeEach(() => {
  vi.resetAllMocks()
  employees.collections.mockResolvedValue({
    items: [employee],
    total: 1,
    page: 1,
    pageSize: 10,
    pageCount: 1,
  })
  employees.getById.mockResolvedValue(employee)
})

describe("list_employees", () => {
  const tool = () => declaredTool(registerListEmployeesTool)

  test("est déclaré en lecture seule", () => {
    expect(tool().config.annotations?.readOnlyHint).toBe(true)
  })

  test("demande 10 employés par défaut et relaie les filtres au service", async () => {
    await tool().handler({
      search: "weston",
      status: "active",
      roleIds: ["r1"],
      zoneIds: ["z1"],
    })
    expect(employees.collections).toHaveBeenCalledWith({
      pageSize: 10,
      search: "weston",
      status: "active",
      roleIds: ["r1"],
      zoneIds: ["z1"],
    })
  })

  test("rend la fiche entière, IBAN compris, sans l'adresse signée de la photo", async () => {
    const result = await tool().handler({})
    const page = jsonOf(result)
    expect(page.total).toBe(1)
    expect(page.items[0]).toMatchObject({
      iban: "WESTON",
      birthDate: "1990-04-12",
      account: { email: "dominic.weston@dynasty8.us" },
      hasPhoto: true,
    })
    expect(page.items[0]).not.toHaveProperty("photoUrl")
    expect(page.items[0]).not.toHaveProperty("photoId")
    expect(result.content[0].text).not.toContain("X-Amz-Signature")
  })

  test("l'entrée refuse un statut inconnu et plus de 50 éléments par page", () => {
    const { inputSchema } = tool().config
    expect(inputSchema?.safeParse({ status: "parti" }).success).toBe(false)
    expect(inputSchema?.safeParse({ pageSize: 51 }).success).toBe(false)
    expect(inputSchema?.safeParse({ status: "suspended" }).success).toBe(true)
  })

  test("sans employee:read, le refus est un résultat lisible", async () => {
    employees.collections.mockRejectedValue(new ForbiddenError("employee:read"))
    const result = await tool().handler({})
    expect(result.isError).toBe(true)
    expect(result.content[0].text).toContain("employee:read")
  })
})

describe("get_employee", () => {
  const tool = () => declaredTool(registerGetEmployeeTool)

  test("lit la fiche par son identifiant", async () => {
    const found = jsonOf(await tool().handler({ id: "e1" }))
    expect(employees.getById).toHaveBeenCalledWith("e1")
    expect(found).toMatchObject({
      firstName: "Dominic",
      iban: "WESTON",
      hasPhoto: true,
    })
    expect(found).not.toHaveProperty("photoUrl")
  })

  test("une fiche sans photo le dit", async () => {
    employees.getById.mockResolvedValue({
      ...employee,
      photoId: null,
      photoUrl: null,
    })
    expect(jsonOf(await tool().handler({ id: "e1" })).hasPhoto).toBe(false)
  })

  test("un identifiant inconnu rend le message du service", async () => {
    employees.getById.mockRejectedValue(new NotFound("Employé introuvable."))
    const result = await tool().handler({ id: "inconnu" })
    expect(result.isError).toBe(true)
    expect(result.content[0].text).toBe("Employé introuvable.")
  })
})
