// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import { EmployeesServicesImpl } from "@/features/employees/services"
import { PropertyCategoriesServicesImpl } from "@/features/property-categories/services"
import { PropertyTypesServicesImpl } from "@/features/property-types/services"
import { TransactionTypesServicesImpl } from "@/features/transaction-types/services"
import { ZonesServicesImpl } from "@/features/zones/services"
import { ForbiddenError } from "@/lib/errors"

import { registerGetFilterOptionsTool } from "../tools/get-filter-options"
import { declaredTool, jsonOf } from "./declared-tool"

vi.mock("@/features/employees/services", () => ({
  EmployeesServicesImpl: { grades: vi.fn() },
}))
vi.mock("@/features/zones/services", () => ({
  ZonesServicesImpl: { collections: vi.fn() },
}))
vi.mock("@/features/transaction-types/services", () => ({
  TransactionTypesServicesImpl: { collections: vi.fn() },
}))
vi.mock("@/features/property-types/services", () => ({
  PropertyTypesServicesImpl: { visible: vi.fn() },
}))
vi.mock("@/features/property-categories/services", () => ({
  PropertyCategoriesServicesImpl: { visible: vi.fn() },
}))

const employees = vi.mocked(EmployeesServicesImpl)
const zones = vi.mocked(ZonesServicesImpl)
const types = vi.mocked(TransactionTypesServicesImpl)
const propertyTypes = vi.mocked(PropertyTypesServicesImpl)
const categories = vi.mocked(PropertyCategoriesServicesImpl)

const date = new Date("2026-11-01T10:00:00.000Z")

function page<T>(items: T[], total = items.length) {
  return { items, total, page: 1, pageSize: 100, pageCount: 1 }
}

beforeEach(() => {
  vi.resetAllMocks()
  zones.collections.mockResolvedValue(
    page([
      {
        id: "z1",
        name: "Nord",
        description: null,
        transactionTypeCount: 2,
        createdAt: date,
        updatedAt: date,
      },
    ])
  )
  types.collections.mockResolvedValue(
    page([
      {
        id: "t1",
        name: "Location Nord",
        value: 10,
        operator: "increase",
        commercialMode: "rental",
        zone: { id: "z1", name: "Nord" },
        createdAt: date,
        updatedAt: date,
      },
    ])
  )
  propertyTypes.visible.mockResolvedValue([{ id: "pt1", name: "Appartement" }])
  categories.visible.mockResolvedValue([{ id: "cat1", name: "Luxe" }])
  employees.grades.mockResolvedValue([
    { id: "r0", name: "Admin", level: 0, kind: "system", assignable: false },
    { id: "r1", name: "Patron", level: 1, kind: "default", assignable: false },
  ])
})

describe("get_filter_options", () => {
  test("est déclaré en lecture seule", () => {
    expect(
      declaredTool(registerGetFilterOptionsTool).config.annotations
        ?.readOnlyHint
    ).toBe(true)
  })

  test("rend les statuts avec les mots de la V1, les modes et les valeurs de chaque filtre", async () => {
    const options = jsonOf(
      await declaredTool(registerGetFilterOptionsTool).handler({})
    )
    expect(options.statuses).toEqual([
      { value: "ongoing", label: "En cours" },
      { value: "terminated", label: "Résilié" },
      { value: "investigation", label: "Perquisition" },
      { value: "missing", label: "Disparition" },
      { value: "deceased", label: "Décès" },
    ])
    expect(options.commercialModes).toEqual([
      { value: "rental", label: "Location" },
      { value: "sale", label: "Vente" },
    ])
    expect(options.noZoneValue).toBe("none")
    expect(options.zones).toEqual([{ id: "z1", name: "Nord" }])
    expect(options.transactionTypes[0]).toMatchObject({
      id: "t1",
      commercialMode: "rental",
      operator: "increase",
      value: 10,
      zone: { id: "z1", name: "Nord" },
    })
    expect(options.propertyTypes).toEqual([{ id: "pt1", name: "Appartement" }])
    expect(options.propertyCategories).toEqual([{ id: "cat1", name: "Luxe" }])
    expect(options.unavailable).toEqual([])
    expect(options.truncated).toEqual([])
  })

  test("rend les statuts des employés et les grades, sans le rôle système", async () => {
    const options = jsonOf(
      await declaredTool(registerGetFilterOptionsTool).handler({})
    )
    expect(options.employeeStatuses).toEqual([
      { value: "active", label: "Actif" },
      { value: "suspended", label: "Suspendu" },
    ])
    expect(options.grades).toEqual([{ id: "r1", name: "Patron", level: 1 }])
  })

  test("sans droit sur les employés, les grades sont nuls et expliqués", async () => {
    employees.grades.mockRejectedValue(new ForbiddenError("employee:read"))
    const options = jsonOf(
      await declaredTool(registerGetFilterOptionsTool).handler({})
    )
    expect(options.grades).toBeNull()
    expect(options.unavailable).toEqual([
      {
        section: "grades",
        reason: expect.stringContaining("employee:read"),
      },
    ])
    expect(options.zones).toHaveLength(1)
  })

  test("une section refusée au rôle est nulle et expliquée, les autres restent lues", async () => {
    zones.collections.mockRejectedValue(new ForbiddenError("zone:read"))
    const result = await declaredTool(registerGetFilterOptionsTool).handler({})
    expect(result.isError).toBeUndefined()
    const options = jsonOf(result)
    expect(options.zones).toBeNull()
    expect(options.unavailable).toEqual([
      { section: "zones", reason: expect.stringContaining("zone:read") },
    ])
    expect(options.transactionTypes).toHaveLength(1)
    expect(options.propertyCategories).toHaveLength(1)
  })

  test("une liste plus longue que la page est signalée, jamais présentée comme complète", async () => {
    types.collections.mockResolvedValue(
      page(
        [
          {
            id: "t1",
            name: "Location Nord",
            value: 10,
            operator: "increase" as const,
            commercialMode: "rental" as const,
            zone: null,
            createdAt: date,
            updatedAt: date,
          },
        ],
        150
      )
    )
    const options = jsonOf(
      await declaredTool(registerGetFilterOptionsTool).handler({})
    )
    expect(options.truncated).toEqual(["transactionTypes"])
  })

  test("une panne n'est pas un refus : résultat d'erreur générique, sans détail technique", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    propertyTypes.visible.mockRejectedValue(new Error("connexion à pg perdue"))
    const result = await declaredTool(registerGetFilterOptionsTool).handler({})
    expect(result.isError).toBe(true)
    expect(result.content[0].text).not.toContain("pg")
  })
})
