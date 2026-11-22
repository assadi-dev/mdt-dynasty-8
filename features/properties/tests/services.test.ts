// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import { BadRequest, Conflict, NotFound } from "@/core/http/http-errors"
import type { PropertiesSqlInfer } from "@/db/schemas"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { AuditServicesImpl } from "@/features/audit/services"
import { PropertyCategoriesServicesImpl } from "@/features/property-categories/services"
import type { PropertyPhoto } from "@/features/property-photos/dto/schema"
import { PropertyPhotosServicesImpl } from "@/features/property-photos/services"
import { PropertyTypesServicesImpl } from "@/features/property-types/services"
import {
  ForbiddenError,
  UnauthenticatedError,
  ValidationError,
} from "@/lib/errors"
import { markdownToDoc } from "@/lib/tiptap"

import type { CreatePropertyDto } from "../dto/schema"
import type {
  CatalogPropertyDetailRow,
  CatalogPropertyRow,
  PropertyOptionRow,
} from "../entities/repository"
import { PropertiesReadRepositoriesImpl } from "../repositories/read"
import { PropertiesWriteRepositoriesImpl } from "../repositories/write"
import { PropertiesServicesImpl } from "../services"

vi.mock("@/features/accounts/services", () => ({
  AccountsServicesImpl: { requirePermission: vi.fn() },
}))
// Le journal : l'écriture est une simulation, mais `changes` et `values` sont les vraies fonctions pures, pour que ces tests
// vérifient aussi ce que le journal écrirait.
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
vi.mock("@/features/property-types/services", () => ({
  PropertyTypesServicesImpl: { getById: vi.fn() },
}))
vi.mock("@/features/property-categories/services", () => ({
  PropertyCategoriesServicesImpl: { getById: vi.fn() },
}))
vi.mock("@/features/property-photos/services", () => ({
  PropertyPhotosServicesImpl: {
    list: vi.fn(),
    listMany: vi.fn(),
    coverUrls: vi.fn(),
    uncheckedCoverUrls: vi.fn(),
    uncheckedList: vi.fn(),
    attach: vi.fn(),
    replace: vi.fn(),
  },
}))
vi.mock("../repositories/read", () => ({
  PropertiesReadRepositoriesImpl: {
    findById: vi.fn(),
    findByIds: vi.fn(),
    findReferenceNames: vi.fn(),
    findOnlineOptions: vi.fn(),
    findPage: vi.fn(),
    findCatalogPage: vi.fn(),
    findCatalogDetail: vi.fn(),
    findCatalogReference: vi.fn(),
    findCatalogSimilar: vi.fn(),
  },
}))
vi.mock("../repositories/write", () => ({
  PropertiesWriteRepositoriesImpl: {
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
    updateManyFlags: vi.fn(),
  },
}))

const accounts = vi.mocked(AccountsServicesImpl)
const audit = vi.mocked(AuditServicesImpl)
const types = vi.mocked(PropertyTypesServicesImpl)
const categories = vi.mocked(PropertyCategoriesServicesImpl)
const photosService = vi.mocked(PropertyPhotosServicesImpl)
const read = vi.mocked(PropertiesReadRepositoriesImpl)
const write = vi.mocked(PropertiesWriteRepositoriesImpl)

const MAP_VIEW = {
  x: -1265.42,
  y: -812.77,
  center: [-1266.28861003861, -811.585365853658] as [number, number],
  zoom: 5,
}

const row: PropertiesSqlInfer = {
  id: "property-id",
  name: "Villa Vespucci Beach",
  typeId: "type-id",
  categoryId: "category-id",
  tagline: "Villa pieds dans l'eau",
  description: markdownToDoc("Grande terrasse."),
  isFurnished: true,
  chestType: "chest",
  chestCapacity: 250,
  address: "4 Vespucci Boulevard, Del Perro",
  mapView: MAP_VIEW,
  commercialMode: "both",
  rentalPrice: 250,
  salePrice: 30000,
  isOnline: true,
  isAvailable: true,
  createdAt: new Date("2026-10-01T10:00:00Z"),
  updatedAt: new Date("2026-10-02T09:00:00Z"),
  deletedAt: null,
}

const photos: PropertyPhoto[] = [
  { id: "media-1", name: "facade.jpg", position: 1 },
  { id: "media-2", name: "salon.jpg", position: 2 },
]

// Le bien tel que le service le rend : les champs de la ligne, ses photos, sans `deletedAt`.
const property = {
  id: "property-id",
  name: "Villa Vespucci Beach",
  typeId: "type-id",
  categoryId: "category-id",
  tagline: "Villa pieds dans l'eau",
  description: "Grande terrasse.",
  isFurnished: true,
  chestType: "chest",
  chestCapacity: 250,
  address: "4 Vespucci Boulevard, Del Perro",
  mapView: MAP_VIEW,
  commercialMode: "both",
  rentalPrice: 250,
  salePrice: 30000,
  isOnline: true,
  isAvailable: true,
  photos,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
}

const CREATE: CreatePropertyDto = {
  name: "Villa Vespucci Beach",
  typeId: "type-id",
  categoryId: "category-id",
  tagline: "Villa pieds dans l'eau",
  address: "4 Vespucci Boulevard, Del Perro",
  commercialMode: "both",
  rentalPrice: 250,
  salePrice: 30000,
  photos: [{ id: "media-1" }, { id: "media-2" }],
}

// Ce que la création écrit en base : les champs du bien, défauts posés, sans photos ni couverture.
const CREATE_ROW = {
  name: "Villa Vespucci Beach",
  typeId: "type-id",
  categoryId: "category-id",
  tagline: "Villa pieds dans l'eau",
  description: markdownToDoc(""),
  isFurnished: false,
  chestType: "none",
  chestCapacity: 0,
  address: "4 Vespucci Boulevard, Del Perro",
  mapView: null,
  commercialMode: "both",
  rentalPrice: 250,
  salePrice: 30000,
  isOnline: true,
  isAvailable: true,
}

const EMPLOYEE_ID = "employee-id"

beforeEach(() => {
  vi.resetAllMocks()
  accounts.requirePermission.mockResolvedValue({
    employeeId: EMPLOYEE_ID,
  } as never)
  read.findByIds.mockResolvedValue([])
  read.findReferenceNames.mockResolvedValue({
    types: [{ id: "type-id", name: "Villa" }],
    categories: [{ id: "category-id", name: "Luxe" }],
  })
  photosService.uncheckedList.mockResolvedValue(photos)
  types.getById.mockResolvedValue({} as never)
  categories.getById.mockResolvedValue({} as never)
  photosService.list.mockResolvedValue(photos)
  photosService.listMany.mockResolvedValue({ "property-id": photos })
  photosService.coverUrls.mockResolvedValue({})
  photosService.attach.mockResolvedValue(photos)
  photosService.replace.mockResolvedValue(photos)
})

// Chaque méthode refuse avant de lire, d'écrire ou même de valider l'entrée.
describe.each([
  [
    "getById",
    "property:read",
    () => PropertiesServicesImpl.getById("property-id"),
  ],
  ["collections", "property:read", () => PropertiesServicesImpl.collections()],
  ["options", "property:read", () => PropertiesServicesImpl.options()],
  [
    "availableCollections",
    "available-properties:read",
    () => PropertiesServicesImpl.availableCollections(),
  ],
  ["create", "property:create", () => PropertiesServicesImpl.create(CREATE)],
  [
    "update",
    "property:update",
    () => PropertiesServicesImpl.update("property-id", { isOnline: false }),
  ],
  [
    "delete",
    "property:delete",
    () => PropertiesServicesImpl.delete("property-id"),
  ],
  [
    "deleteMany",
    "property:delete",
    () => PropertiesServicesImpl.deleteMany({ ids: ["property-id"] }),
  ],
  [
    "setAvailableMany",
    "property:update-availability",
    () =>
      PropertiesServicesImpl.setAvailableMany({
        ids: ["property-id"],
        isAvailable: false,
      }),
  ],
  [
    "setOnlineMany",
    "property:update",
    () =>
      PropertiesServicesImpl.setOnlineMany({
        ids: ["property-id"],
        isOnline: false,
      }),
  ],
] as const)("%s : contrôle d'accès", (_name, permission, call) => {
  test(`exige ${permission}`, async () => {
    await call().catch(() => undefined)
    expect(accounts.requirePermission).toHaveBeenCalledWith(permission)
  })

  test("ForbiddenError sans la permission : ni lecture, ni écriture, ni photos", async () => {
    accounts.requirePermission.mockRejectedValue(new ForbiddenError(permission))
    await expect(call()).rejects.toBeInstanceOf(ForbiddenError)
    for (const method of [
      ...Object.values(read),
      ...Object.values(write),
      ...Object.values(photosService),
      types.getById,
      categories.getById,
    ]) {
      expect(method).not.toHaveBeenCalled()
    }
  })

  test("UnauthenticatedError sans session", async () => {
    accounts.requirePermission.mockRejectedValue(new UnauthenticatedError())
    await expect(call()).rejects.toBeInstanceOf(UnauthenticatedError)
  })
})

describe("getById", () => {
  test("renvoie le bien avec ses photos", async () => {
    read.findById.mockResolvedValue(row)
    expect(await PropertiesServicesImpl.getById("property-id")).toEqual(
      property
    )
    expect(read.findById).toHaveBeenCalledWith("property-id")
    expect(photosService.list).toHaveBeenCalledWith("property-id")
  })

  test("la description, un document TipTap en base, revient en Markdown", async () => {
    read.findById.mockResolvedValue({
      ...row,
      description: {
        type: "doc",
        content: [
          {
            type: "heading",
            attrs: { level: 2 },
            content: [{ type: "text", text: "Salon" }],
          },
          {
            type: "paragraph",
            content: [
              { type: "text", text: "Un " },
              { type: "text", text: "grand", marks: [{ type: "bold" }] },
              { type: "text", text: " séjour." },
            ],
          },
          { type: "paragraph" },
        ],
      },
    })

    const result = await PropertiesServicesImpl.getById("property-id")

    expect(result.description).toBe("## Salon\n\nUn **grand** séjour.")
  })

  test("un bien sans repère revient avec `mapView` nul", async () => {
    read.findById.mockResolvedValue({ ...row, mapView: null })
    expect((await PropertiesServicesImpl.getById("property-id")).mapView).toBe(
      null
    )
  })

  test("NotFound si le bien n'existe pas ou est supprimé : pas de lecture des photos", async () => {
    read.findById.mockResolvedValue(null)
    await expect(PropertiesServicesImpl.getById("nope")).rejects.toBeInstanceOf(
      NotFound
    )
    expect(photosService.list).not.toHaveBeenCalled()
  })

  test("ValidationError sur un identifiant vide : aucune lecture", async () => {
    await expect(PropertiesServicesImpl.getById(" ")).rejects.toBeInstanceOf(
      ValidationError
    )
    expect(read.findById).not.toHaveBeenCalled()
  })
})

describe("availableCollections", () => {
  test("tous les biens, disponibles ou non : `isAvailable` n'est pas forcé", async () => {
    read.findPage.mockResolvedValue({ rows: [row], total: 1, totalPage: 1 })
    const page = await PropertiesServicesImpl.availableCollections({
      search: "vespucci",
    })
    const params = read.findPage.mock.calls[0][0]
    expect(params).toMatchObject({ search: "vespucci" })
    expect(params.isAvailable).toBeUndefined()
    expect(page.items).toEqual([property])
  })

  test("`isAvailable` reste un filtre facultatif, `isOnline` est ignoré", async () => {
    read.findPage.mockResolvedValue({ rows: [], total: 0, totalPage: 0 })
    await PropertiesServicesImpl.availableCollections({
      isAvailable: "false",
      isOnline: "true",
    })
    const params = read.findPage.mock.calls[0][0]
    expect(params.isAvailable).toBe(false)
    expect(params.isOnline).toBeUndefined()
  })

  test("sans argument : première page, sans aucun filtre d'état", async () => {
    read.findPage.mockResolvedValue({ rows: [], total: 0, totalPage: 0 })
    await PropertiesServicesImpl.availableCollections()
    expect(read.findPage).toHaveBeenCalledWith({
      page: 1,
      pageSize: 25,
      orderDirection: "desc",
      orderBy: "createdAt",
      search: "",
      isOnline: undefined,
    })
  })

  test("`property:read` ne suffit pas : c'est `available-properties:read` qui ouvre la liste", async () => {
    accounts.requirePermission.mockImplementation(async (permission) => {
      if (permission !== "property:read") throw new ForbiddenError(permission)
      return {} as never
    })
    await expect(
      PropertiesServicesImpl.availableCollections()
    ).rejects.toBeInstanceOf(ForbiddenError)
    expect(read.findPage).not.toHaveBeenCalled()
  })
})

describe("la disponibilité d'un bien", () => {
  const onlyAvailability = () =>
    PropertiesServicesImpl.update("property-id", { isAvailable: false })

  beforeEach(() => {
    read.findById.mockResolvedValue(row)
    write.update.mockResolvedValue({ ...row, isAvailable: false })
  })

  test("l'interrupteur « Disponible » demande `property:update-availability`", async () => {
    await onlyAvailability()
    expect(accounts.requirePermission).toHaveBeenCalledWith(
      "property:update-availability"
    )
    expect(accounts.requirePermission).not.toHaveBeenCalledWith(
      "property:update"
    )
  })

  test("`available-properties:update-availability` y suffit aussi (la page « Biens disponibles »)", async () => {
    accounts.requirePermission.mockImplementation(async (permission) => {
      if (permission !== "available-properties:update-availability") {
        throw new ForbiddenError(permission)
      }
      return {} as never
    })
    await expect(onlyAvailability()).resolves.toBeDefined()
    expect(write.update).toHaveBeenCalledTimes(1)
  })

  test("`available-properties:update-availability` seule ne permet pas de changer autre chose", async () => {
    accounts.requirePermission.mockImplementation(async (permission) => {
      if (permission !== "available-properties:update-availability") {
        throw new ForbiddenError(permission)
      }
      return {} as never
    })
    await expect(
      PropertiesServicesImpl.update("property-id", { isOnline: false })
    ).rejects.toBeInstanceOf(ForbiddenError)
    expect(write.update).not.toHaveBeenCalled()
  })

  test("`property:update` y suffit aussi (il change tout du bien)", async () => {
    accounts.requirePermission.mockImplementation(async (permission) => {
      if (permission === "property:update-availability") {
        throw new ForbiddenError(permission)
      }
      return {} as never
    })
    await expect(onlyAvailability()).resolves.toBeDefined()
    expect(write.update).toHaveBeenCalledTimes(1)
  })

  test("sans l'une ni l'autre : refus, qui nomme la permission de la disponibilité", async () => {
    accounts.requirePermission.mockImplementation(async (permission) => {
      throw new ForbiddenError(permission)
    })
    await expect(onlyAvailability()).rejects.toMatchObject({
      permission: "property:update-availability",
    })
    expect(write.update).not.toHaveBeenCalled()
  })

  test("`property:update-availability` seule ne permet pas de changer autre chose", async () => {
    accounts.requirePermission.mockImplementation(async (permission) => {
      if (permission !== "property:update-availability") {
        throw new ForbiddenError(permission)
      }
      return {} as never
    })
    await expect(
      PropertiesServicesImpl.update("property-id", {
        isAvailable: false,
        name: "Autre nom",
      })
    ).rejects.toBeInstanceOf(ForbiddenError)
    await expect(
      PropertiesServicesImpl.update("property-id", { isOnline: false })
    ).rejects.toBeInstanceOf(ForbiddenError)
    expect(write.update).not.toHaveBeenCalled()
  })

  test("la disponibilité de plusieurs biens : `available-properties:update-availability` suffit", async () => {
    accounts.requirePermission.mockImplementation(async (permission) => {
      if (permission !== "available-properties:update-availability") {
        throw new ForbiddenError(permission)
      }
      return {} as never
    })
    write.updateManyFlags.mockResolvedValue(["a"])
    await expect(
      PropertiesServicesImpl.setAvailableMany({ ids: ["a"], isAvailable: true })
    ).resolves.toEqual({ success: ["a"], fail: [] })
  })

  test("la disponibilité de plusieurs biens : `property:update` suffit aussi", async () => {
    accounts.requirePermission.mockImplementation(async (permission) => {
      if (permission === "property:update-availability") {
        throw new ForbiddenError(permission)
      }
      return {} as never
    })
    write.updateManyFlags.mockResolvedValue(["a"])
    await expect(
      PropertiesServicesImpl.setAvailableMany({
        ids: ["a"],
        isAvailable: true,
      })
    ).resolves.toEqual({ success: ["a"], fail: [] })
  })
})

describe("collections", () => {
  test("sans argument : première page, défauts transmis au repository", async () => {
    read.findPage.mockResolvedValue({ rows: [row], total: 1, totalPage: 1 })
    const page = await PropertiesServicesImpl.collections()
    expect(read.findPage).toHaveBeenCalledWith({
      page: 1,
      pageSize: 25,
      orderDirection: "desc",
      orderBy: "createdAt",
      search: "",
    })
    expect(page).toEqual({
      items: [property],
      total: 1,
      page: 1,
      pageSize: 25,
      pageCount: 1,
    })
  })

  test("les photos de toute la page se lisent en une seule fois", async () => {
    const other = { ...row, id: "other-id" }
    read.findPage.mockResolvedValue({
      rows: [row, other],
      total: 2,
      totalPage: 1,
    })
    photosService.listMany.mockResolvedValue({ "property-id": photos })

    const page = await PropertiesServicesImpl.collections()

    expect(photosService.listMany).toHaveBeenCalledTimes(1)
    expect(photosService.listMany).toHaveBeenCalledWith([
      "property-id",
      "other-id",
    ])
    // Un bien sans photo a une liste vide.
    expect(page.items.map((item) => item.photos.length)).toEqual([2, 0])
  })

  test("transmet la recherche, les filtres et le tri, convertis depuis la query string", async () => {
    read.findPage.mockResolvedValue({ rows: [], total: 41, totalPage: 3 })
    const page = await PropertiesServicesImpl.collections({
      search: " vespucci ",
      typeId: "type-id",
      categoryId: "category-id",
      commercialMode: "sale",
      isOnline: "true",
      isAvailable: "false",
      orderBy: "salePrice",
      orderDirection: "asc",
      page: "2",
      pageSize: "20",
    })
    expect(read.findPage).toHaveBeenCalledWith({
      search: "vespucci",
      typeId: "type-id",
      categoryId: "category-id",
      commercialMode: "sale",
      isOnline: true,
      isAvailable: false,
      orderBy: "salePrice",
      orderDirection: "asc",
      page: 2,
      pageSize: 20,
    })
    expect(page).toMatchObject({ total: 41, page: 2, pageCount: 3 })
  })

  test("ValidationError sur une colonne de tri, un mode ou un filtre inconnus : aucune lecture", async () => {
    for (const query of [
      { orderBy: "deletedAt" },
      { commercialMode: "gift" },
      { isOnline: "peut-être" },
      { pageSize: "1000" },
    ]) {
      await expect(
        PropertiesServicesImpl.collections(query as never)
      ).rejects.toBeInstanceOf(ValidationError)
    }
    expect(read.findPage).not.toHaveBeenCalled()
  })
})

// Un bien de la liste de choix tel que le repository le lit (avec le nom de son type de propriété).
const optionRow = (
  id: string,
  type: { id: string; name: string } | null,
  overrides: Partial<PropertyOptionRow> = {}
): PropertyOptionRow => ({
  id,
  name: `Bien ${id}`,
  typeId: type?.id ?? null,
  typeName: type?.name ?? null,
  commercialMode: "both",
  rentalPrice: 250,
  salePrice: 30000,
  isAvailable: true,
  ...overrides,
})

const FLAT = { id: "type-flat", name: "Appartement" }
const GARAGE = { id: "type-garage", name: "Garage" }

describe("catalogCollections (catalogue public)", () => {
  const catalogRow = (
    id: string,
    isAvailable = true
  ): { id: string; name: string; isAvailable: boolean } => ({
    id,
    name: `Bien ${id}`,
    isAvailable,
  })

  test("publique : ni session ni permission ; première page, défauts transmis au repository", async () => {
    read.findCatalogPage.mockResolvedValue({
      rows: [],
      total: 0,
      availableTotal: 0,
    })
    photosService.uncheckedCoverUrls.mockResolvedValue({})

    const page = await PropertiesServicesImpl.catalogCollections()

    expect(accounts.requirePermission).not.toHaveBeenCalled()
    expect(read.findCatalogPage).toHaveBeenCalledWith({
      page: 1,
      pageSize: 25,
      orderDirection: "desc",
      orderBy: "createdAt",
      search: "",
    })
    // Jamais la liste du back-office ni les couvertures sous permission.
    expect(read.findPage).not.toHaveBeenCalled()
    expect(photosService.coverUrls).not.toHaveBeenCalled()
    expect(page).toEqual({
      items: [],
      total: 0,
      page: 1,
      pageSize: 25,
      pageCount: 0,
      availableTotal: 0,
    })
  })

  test("la projection publique : id, nom, état et couverture, aucun champ sensible", async () => {
    read.findCatalogPage.mockResolvedValue({
      rows: [catalogRow("a"), catalogRow("b", false)],
      total: 30,
      availableTotal: 21,
    })
    photosService.uncheckedCoverUrls.mockResolvedValue({
      a: "/api/v1/media?key=photos%2Fproperties%2Fa.jpg",
      b: "/api/v1/media?key=photos%2Fproperties%2Fb.jpg",
    })

    const page = await PropertiesServicesImpl.catalogCollections({
      pageSize: "12",
    })

    // Les couvertures de toute la page, en une seule lecture.
    expect(photosService.uncheckedCoverUrls).toHaveBeenCalledTimes(1)
    expect(photosService.uncheckedCoverUrls).toHaveBeenCalledWith(["a", "b"])
    expect(page.items).toEqual([
      {
        id: "a",
        name: "Bien a",
        status: "available",
        coverUrl: "/api/v1/media?key=photos%2Fproperties%2Fa.jpg",
      },
      {
        id: "b",
        name: "Bien b",
        status: "unavailable",
        coverUrl: "/api/v1/media?key=photos%2Fproperties%2Fb.jpg",
      },
    ])
    for (const item of page.items) {
      expect(Object.keys(item).sort()).toEqual([
        "coverUrl",
        "id",
        "name",
        "status",
      ])
    }
    expect(page).toMatchObject({
      total: 30,
      availableTotal: 21,
      pageSize: 12,
      pageCount: 3,
    })
  })

  test("une couverture disparue entre les deux lectures : `coverUrl` à null, la carte garde son image de secours", async () => {
    read.findCatalogPage.mockResolvedValue({
      rows: [catalogRow("a")],
      total: 1,
      availableTotal: 1,
    })
    photosService.uncheckedCoverUrls.mockResolvedValue({})

    const page = await PropertiesServicesImpl.catalogCollections()

    expect(page.items[0]?.coverUrl).toBeNull()
  })

  test("transmet la recherche, les filtres et le tri, convertis depuis la query string", async () => {
    read.findCatalogPage.mockResolvedValue({
      rows: [],
      total: 0,
      availableTotal: 0,
    })
    photosService.uncheckedCoverUrls.mockResolvedValue({})

    await PropertiesServicesImpl.catalogCollections({
      search: "  villa  ",
      typeId: "type-id",
      categoryId: "category-id",
      isAvailable: "false",
      orderBy: "name",
      orderDirection: "asc",
      page: "3",
      pageSize: "12",
    })

    expect(read.findCatalogPage).toHaveBeenCalledWith({
      search: "villa",
      typeId: "type-id",
      categoryId: "category-id",
      isAvailable: false,
      orderBy: "name",
      orderDirection: "asc",
      page: 3,
      pageSize: 12,
    })
  })

  test("un visiteur ne peut pas demander les biens hors ligne : `isOnline` et `commercialMode` sont ignorés", async () => {
    read.findCatalogPage.mockResolvedValue({
      rows: [],
      total: 0,
      availableTotal: 0,
    })
    photosService.uncheckedCoverUrls.mockResolvedValue({})

    await PropertiesServicesImpl.catalogCollections({
      isOnline: "false",
      commercialMode: "sale",
    } as never)

    const params = read.findCatalogPage.mock.calls[0]?.[0]
    expect(params).not.toHaveProperty("isOnline")
    expect(params).not.toHaveProperty("commercialMode")
  })

  test.each([
    ["un tri par prix", { orderBy: "rentalPrice" }],
    ["un tri inconnu", { orderBy: "deletedAt" }],
    ["une page invalide", { page: "abc" }],
    ["une page trop grande", { pageSize: "1000" }],
    ["une disponibilité illisible", { isAvailable: "peut-être" }],
  ])("%s : ValidationError, sans lecture", async (_label, query) => {
    await expect(
      PropertiesServicesImpl.catalogCollections(query as never)
    ).rejects.toBeInstanceOf(ValidationError)
    expect(read.findCatalogPage).not.toHaveBeenCalled()
    expect(photosService.uncheckedCoverUrls).not.toHaveBeenCalled()
  })
})

describe("catalogDetail (fiche publique)", () => {
  const ID = "c2ae7c22-df4a-49df-b342-b634cd73f437"

  const detailRow = (
    overrides: Partial<CatalogPropertyDetailRow> = {}
  ): CatalogPropertyDetailRow => ({
    id: ID,
    name: "Villa Vespucci Beach",
    tagline: "Villa pieds dans l'eau",
    address: "4 Vespucci Boulevard, Del Perro",
    description: markdownToDoc("Grande terrasse."),
    isAvailable: true,
    mapView: MAP_VIEW,
    commercialMode: "both",
    rentalPrice: 250,
    salePrice: 30000,
    chestType: "chest",
    chestCapacity: 350,
    isFurnished: true,
    typeName: "Villa",
    categoryName: "Prestige",
    ...overrides,
  })

  const detailPhotos: PropertyPhoto[] = [
    {
      id: "media-1",
      name: "facade.jpg",
      position: 1,
      url: "/api/v1/media?key=photos%2Fproperties%2F1.jpg",
    },
    {
      id: "media-2",
      name: "salon.jpg",
      position: 2,
      url: "/api/v1/media?key=photos%2Fproperties%2F2.jpg",
    },
  ]

  test("publique : ni session ni permission ; la projection publique, sans aucun champ sensible", async () => {
    read.findCatalogDetail.mockResolvedValue(detailRow())
    photosService.uncheckedList.mockResolvedValue(detailPhotos)

    const detail = await PropertiesServicesImpl.catalogDetail(ID)

    expect(accounts.requirePermission).not.toHaveBeenCalled()
    expect(read.findCatalogDetail).toHaveBeenCalledWith(ID)
    // Les photos sans contrôle de droits, jamais la lecture sous `property:read`.
    expect(photosService.uncheckedList).toHaveBeenCalledWith(ID)
    expect(photosService.list).not.toHaveBeenCalled()
    expect(read.findById).not.toHaveBeenCalled()
    expect(detail).toEqual({
      id: ID,
      name: "Villa Vespucci Beach",
      tagline: "Villa pieds dans l'eau",
      address: "4 Vespucci Boulevard, Del Perro",
      description: "Grande terrasse.",
      status: "available",
      typeName: "Villa",
      categoryName: "Prestige",
      // Dans l'ordre, la première est la couverture ; ni le nom du fichier ni sa position.
      photos: [
        { id: "media-1", url: "/api/v1/media?key=photos%2Fproperties%2F1.jpg" },
        { id: "media-2", url: "/api/v1/media?key=photos%2Fproperties%2F2.jpg" },
      ],
      mapView: MAP_VIEW,
      prices: { rental: 250, sale: 30000 },
      storage: { type: "chest", capacity: 350 },
      isFurnished: true,
    })
    // Jamais le mode, l'état interne ni les dates.
    expect(Object.keys(detail).sort()).toEqual([
      "address",
      "categoryName",
      "description",
      "id",
      "isFurnished",
      "mapView",
      "name",
      "photos",
      "prices",
      "status",
      "storage",
      "tagline",
      "typeName",
    ])
  })

  test("sans coffre ou « sur demande », aucune capacité n'est exposée ; une adresse vide est `null`", async () => {
    photosService.uncheckedList.mockResolvedValue(detailPhotos)

    read.findCatalogDetail.mockResolvedValue(
      detailRow({ chestType: "none", chestCapacity: 0, address: "   " })
    )
    const none = await PropertiesServicesImpl.catalogDetail(ID)
    expect(none.storage).toEqual({ type: "none", capacity: null })
    expect(none.address).toBeNull()

    read.findCatalogDetail.mockResolvedValue(
      detailRow({ chestType: "onRequest", chestCapacity: 0, address: null })
    )
    const onRequest = await PropertiesServicesImpl.catalogDetail(ID)
    expect(onRequest.storage).toEqual({ type: "onRequest", capacity: null })
    expect(onRequest.address).toBeNull()
  })

  test.each([
    [
      "location seule : le loyer, pas de prix de vente",
      "rental",
      250,
      0,
      { rental: 250, sale: null },
    ],
    [
      "vente seule : le prix de vente, pas de loyer",
      "sale",
      0,
      30000,
      { rental: null, sale: 30000 },
    ],
    [
      "les deux : les deux prix",
      "both",
      250,
      30000,
      { rental: 250, sale: 30000 },
    ],
  ] as const)(
    "%s",
    async (_label, commercialMode, rentalPrice, salePrice, prices) => {
      read.findCatalogDetail.mockResolvedValue(
        detailRow({ commercialMode, rentalPrice, salePrice })
      )
      photosService.uncheckedList.mockResolvedValue(detailPhotos)

      expect((await PropertiesServicesImpl.catalogDetail(ID)).prices).toEqual(
        prices
      )
    }
  )

  test("sans repère, ni description, ni type visible : `mapView`, `description` et `typeName` à null ; indisponible", async () => {
    read.findCatalogDetail.mockResolvedValue(
      detailRow({
        mapView: null,
        description: markdownToDoc("   "),
        typeName: null,
        isAvailable: false,
      })
    )
    photosService.uncheckedList.mockResolvedValue(detailPhotos)

    const detail = await PropertiesServicesImpl.catalogDetail(ID)

    expect(detail).toMatchObject({
      mapView: null,
      description: null,
      typeName: null,
      status: "unavailable",
    })
  })

  // Le repository applique la règle « bien catalogué » en SQL (`catalogued`) : pour un bien supprimé, hors ligne ou sans
  // photo active, il ne trouve rien, exactement comme pour un id inconnu. Le service en fait **la même erreur, avec le même
  // message** : rien ne laisse deviner que le bien existe hors du catalogue.
  test.each([
    ["inexistant"],
    ["supprimé (`deletedAt`)"],
    ["hors ligne (`isOnline = false`)"],
    ["en ligne mais sans photo active"],
  ])(
    "un bien %s : NotFound « Bien introuvable. », sans lire ses photos",
    async () => {
      read.findCatalogDetail.mockResolvedValue(null)

      const error = await PropertiesServicesImpl.catalogDetail(ID).catch(
        (caught: unknown) => caught
      )

      expect(error).toBeInstanceOf(NotFound)
      expect((error as NotFound).message).toBe("Bien introuvable.")
      expect(photosService.uncheckedList).not.toHaveBeenCalled()
    }
  )

  test.each([
    ["un texte quelconque", "gallery-villa-aurore"],
    ["un identifiant vide", ""],
    ["une injection", "' or 1=1 --"],
  ])(
    "un id mal formé (%s) : la même NotFound (et non 400), sans lecture",
    async (_label, id) => {
      const error = await PropertiesServicesImpl.catalogDetail(id).catch(
        (caught: unknown) => caught
      )

      expect(error).toBeInstanceOf(NotFound)
      expect((error as NotFound).message).toBe("Bien introuvable.")
      expect(read.findCatalogDetail).not.toHaveBeenCalled()
    }
  )
})

describe("catalogSimilar (biens similaires de la fiche)", () => {
  const ID = "c2ae7c22-df4a-49df-b342-b634cd73f437"
  const REFERENCE = { id: ID, typeId: "type-id", categoryId: "category-id" }

  const similarRow = (
    id: string,
    overrides: Partial<CatalogPropertyRow> = {}
  ): CatalogPropertyRow => ({
    id,
    name: `Bien ${id}`,
    isAvailable: true,
    ...overrides,
  })

  test("publique : cherche d'après la catégorie et le type du bien, 5 au plus, et rend la projection du catalogue", async () => {
    read.findCatalogReference.mockResolvedValue(REFERENCE)
    read.findCatalogSimilar.mockResolvedValue([
      similarRow("a"),
      similarRow("b", { isAvailable: false }),
    ])
    photosService.uncheckedCoverUrls.mockResolvedValue({
      a: "/api/v1/media?key=photos%2Fa.jpg",
      b: "/api/v1/media?key=photos%2Fb.jpg",
    })

    const similar = await PropertiesServicesImpl.catalogSimilar(ID)

    expect(accounts.requirePermission).not.toHaveBeenCalled()
    expect(read.findCatalogReference).toHaveBeenCalledWith(ID)
    // Le bien lui-même (`id`), sa catégorie et son type : de quoi exclure le bien et chercher ses similaires ; 5 au plus.
    expect(read.findCatalogSimilar).toHaveBeenCalledWith(REFERENCE, 5)
    expect(photosService.uncheckedCoverUrls).toHaveBeenCalledWith(["a", "b"])
    // Les couvertures sans contrôle de droits, jamais la lecture sous `property:read`.
    expect(photosService.coverUrls).not.toHaveBeenCalled()
    // Un bien indisponible reste dans la liste (« Non disponible »), seule sa carte le dit. Aucun prix, aucune adresse.
    expect(similar).toEqual([
      {
        id: "a",
        name: "Bien a",
        status: "available",
        coverUrl: "/api/v1/media?key=photos%2Fa.jpg",
      },
      {
        id: "b",
        name: "Bien b",
        status: "unavailable",
        coverUrl: "/api/v1/media?key=photos%2Fb.jpg",
      },
    ])
  })

  test("un bien sans type : la recherche part quand même (la catégorie seule), le type est `null`", async () => {
    const withoutType = { ...REFERENCE, typeId: null }
    read.findCatalogReference.mockResolvedValue(withoutType)
    read.findCatalogSimilar.mockResolvedValue([similarRow("a")])
    photosService.uncheckedCoverUrls.mockResolvedValue({})

    await PropertiesServicesImpl.catalogSimilar(ID)

    expect(read.findCatalogSimilar).toHaveBeenCalledWith(withoutType, 5)
  })

  test("aucun bien similaire : une liste vide (la fiche masque sa section), sans lire de couverture", async () => {
    read.findCatalogReference.mockResolvedValue(REFERENCE)
    read.findCatalogSimilar.mockResolvedValue([])

    expect(await PropertiesServicesImpl.catalogSimilar(ID)).toEqual([])
    expect(photosService.uncheckedCoverUrls).not.toHaveBeenCalled()
  })

  test("une couverture retirée entre-temps : la carte garde `coverUrl: null`, la liste reste", async () => {
    read.findCatalogReference.mockResolvedValue(REFERENCE)
    read.findCatalogSimilar.mockResolvedValue([similarRow("a")])
    photosService.uncheckedCoverUrls.mockResolvedValue({})

    const [property] = await PropertiesServicesImpl.catalogSimilar(ID)

    expect(property?.coverUrl).toBeNull()
  })

  // Le bien lui-même n'est pas lisible : comme sa fiche, « introuvable », sans chercher de similaires.
  test.each([
    ["inexistant"],
    ["supprimé (`deletedAt`)"],
    ["hors ligne (`isOnline = false`)"],
    ["en ligne mais sans photo active"],
  ])(
    "un bien %s : NotFound « Bien introuvable. », sans chercher de similaires",
    async () => {
      read.findCatalogReference.mockResolvedValue(null)

      const error = await PropertiesServicesImpl.catalogSimilar(ID).catch(
        (caught: unknown) => caught
      )

      expect(error).toBeInstanceOf(NotFound)
      expect((error as NotFound).message).toBe("Bien introuvable.")
      expect(read.findCatalogSimilar).not.toHaveBeenCalled()
    }
  )

  test.each([
    ["un texte quelconque", "gallery-villa-aurore"],
    ["un identifiant vide", ""],
    ["une injection", "' or 1=1 --"],
  ])(
    "un id mal formé (%s) : la même NotFound (et non 400), sans lecture",
    async (_label, id) => {
      const error = await PropertiesServicesImpl.catalogSimilar(id).catch(
        (caught: unknown) => caught
      )

      expect(error).toBeInstanceOf(NotFound)
      expect((error as NotFound).message).toBe("Bien introuvable.")
      expect(read.findCatalogReference).not.toHaveBeenCalled()
      expect(read.findCatalogSimilar).not.toHaveBeenCalled()
    }
  )
})

describe("options", () => {
  test("groupe les biens par type de propriété, dans l'ordre où le repository les range, chaque groupe avec ses biens", async () => {
    read.findOnlineOptions.mockResolvedValue([
      optionRow("a", FLAT),
      optionRow("b", FLAT),
      optionRow("c", GARAGE),
    ])

    const groups = await PropertiesServicesImpl.options()

    expect(groups.map((group) => group.type)).toEqual([FLAT, GARAGE])
    expect(groups[0].properties.map((item) => item.id)).toEqual(["a", "b"])
    expect(groups[1].properties.map((item) => item.id)).toEqual(["c"])
  })

  test("un type qui revient plus loin dans la liste rejoint son groupe (un seul groupe par type)", async () => {
    read.findOnlineOptions.mockResolvedValue([
      optionRow("a", FLAT),
      optionRow("b", GARAGE),
      optionRow("c", FLAT),
    ])

    const groups = await PropertiesServicesImpl.options()

    expect(groups.map((group) => group.type?.id)).toEqual([
      "type-flat",
      "type-garage",
    ])
    expect(groups[0].properties.map((item) => item.id)).toEqual(["a", "c"])
  })

  test("les biens sans type forment un dernier groupe `type: null`, et ne sont pas perdus", async () => {
    read.findOnlineOptions.mockResolvedValue([
      optionRow("a", FLAT),
      optionRow("b", null),
      optionRow("c", null),
    ])

    const groups = await PropertiesServicesImpl.options()

    expect(groups.map((group) => group.type)).toEqual([FLAT, null])
    expect(groups[1].properties.map((item) => item.id)).toEqual(["b", "c"])
  })

  test("chaque bien porte de quoi le choisir et le chiffrer : mode, loyer, prix de vente, disponibilité, couverture", async () => {
    read.findOnlineOptions.mockResolvedValue([
      optionRow("a", FLAT, {
        commercialMode: "rental",
        rentalPrice: 60,
        salePrice: 0,
        isAvailable: false,
      }),
      optionRow("b", FLAT),
    ])
    photosService.coverUrls.mockResolvedValue({
      a: "https://signed.test/a.jpg",
    })

    const [group] = await PropertiesServicesImpl.options()

    expect(group.properties).toEqual([
      {
        id: "a",
        name: "Bien a",
        commercialMode: "rental",
        rentalPrice: 60,
        salePrice: 0,
        isAvailable: false,
        coverUrl: "https://signed.test/a.jpg",
      },
      {
        id: "b",
        name: "Bien b",
        commercialMode: "both",
        rentalPrice: 250,
        salePrice: 30000,
        isAvailable: true,
        // Sans photo : pas d'adresse.
        coverUrl: null,
      },
    ])
  })

  test("les couvertures de tous les biens se lisent en une seule fois", async () => {
    read.findOnlineOptions.mockResolvedValue([
      optionRow("a", FLAT),
      optionRow("b", GARAGE),
    ])

    await PropertiesServicesImpl.options()

    expect(photosService.coverUrls).toHaveBeenCalledTimes(1)
    expect(photosService.coverUrls).toHaveBeenCalledWith(["a", "b"])
  })

  test("aucun bien en ligne : une liste vide", async () => {
    read.findOnlineOptions.mockResolvedValue([])

    expect(await PropertiesServicesImpl.options()).toEqual([])
  })
})

describe("create", () => {
  test("écrit le bien sans ses photos, puis attache leurs médias dans l'ordre (la première est la couverture), et rend le bien avec elles", async () => {
    write.create.mockResolvedValue(row)

    const created = await PropertiesServicesImpl.create(CREATE)

    expect(write.create).toHaveBeenCalledWith(CREATE_ROW)
    expect(photosService.attach).toHaveBeenCalledWith("property-id", {
      mediaIds: ["media-1", "media-2"],
    })
    expect(created).toEqual(property)
  })

  test("la description (du Markdown dans l'app) s'écrit en document TipTap", async () => {
    write.create.mockResolvedValue(row)

    await PropertiesServicesImpl.create({
      ...CREATE,
      description: "Première ligne\n\nSeconde ligne",
    })

    expect(write.create).toHaveBeenCalledWith(
      expect.objectContaining({
        description: markdownToDoc("Première ligne\n\nSeconde ligne"),
      })
    )
  })

  test("la mise en forme du Markdown (titre, gras, liste) est gardée dans le document", async () => {
    write.create.mockResolvedValue(row)

    await PropertiesServicesImpl.create({
      ...CREATE,
      description: "## Salon\n\nUn **grand** séjour.\n\n- terrasse\n- garage",
    })

    const { description } = write.create.mock.calls[0]?.[0] ?? {}
    expect(description?.content.map((node) => node.type)).toEqual([
      "heading",
      "paragraph",
      "bulletList",
    ])
    expect(description?.content[0]).toMatchObject({
      type: "heading",
      attrs: { level: 2 },
    })
    expect(description?.content[1]?.content).toContainEqual({
      type: "text",
      text: "grand",
      marks: [{ type: "bold" }],
    })
  })

  test("vérifie le type et la catégorie par leurs services, avant d'écrire", async () => {
    write.create.mockResolvedValue(row)
    read.findById.mockResolvedValue(row)

    await PropertiesServicesImpl.create(CREATE)

    expect(types.getById).toHaveBeenCalledWith("type-id")
    expect(categories.getById).toHaveBeenCalledWith("category-id")
  })

  test("un type inconnu est une erreur de saisie (BadRequest), pas un 404 : aucune écriture", async () => {
    types.getById.mockRejectedValue(new NotFound("Type de bien introuvable."))
    await expect(PropertiesServicesImpl.create(CREATE)).rejects.toMatchObject({
      constructor: BadRequest,
      message: "Type de propriété introuvable.",
    })
    expect(write.create).not.toHaveBeenCalled()
  })

  test("une catégorie inconnue est une erreur de saisie (BadRequest) : aucune écriture", async () => {
    categories.getById.mockRejectedValue(new NotFound("introuvable"))
    await expect(PropertiesServicesImpl.create(CREATE)).rejects.toMatchObject({
      constructor: BadRequest,
      message: "Catégorie de bien introuvable.",
    })
    expect(write.create).not.toHaveBeenCalled()
  })

  test("un refus d'accès aux types n'est pas pris pour une saisie erronée", async () => {
    types.getById.mockRejectedValue(new ForbiddenError("property-type:read"))
    await expect(PropertiesServicesImpl.create(CREATE)).rejects.toBeInstanceOf(
      ForbiddenError
    )
    expect(write.create).not.toHaveBeenCalled()
  })

  test("si les photos ne s'ajoutent pas, le bien créé n'est pas gardé et l'erreur remonte", async () => {
    write.create.mockResolvedValue(row)
    write.delete.mockResolvedValue(true)
    photosService.attach.mockRejectedValue(new BadRequest("média inconnu"))

    await expect(PropertiesServicesImpl.create(CREATE)).rejects.toBeInstanceOf(
      BadRequest
    )
    expect(write.delete).toHaveBeenCalledWith("property-id")
  })

  test("sans le droit de modifier (photos) : le bien n'est pas gardé non plus", async () => {
    write.create.mockResolvedValue(row)
    write.delete.mockResolvedValue(true)
    photosService.attach.mockRejectedValue(
      new ForbiddenError("property:update")
    )

    await expect(PropertiesServicesImpl.create(CREATE)).rejects.toBeInstanceOf(
      ForbiddenError
    )
    expect(write.delete).toHaveBeenCalledWith("property-id")
  })

  test("le prix d'un mode non choisi part à 0, la capacité sans coffre aussi", async () => {
    write.create.mockResolvedValue(row)
    read.findById.mockResolvedValue(row)

    await PropertiesServicesImpl.create({
      ...CREATE,
      commercialMode: "sale",
      rentalPrice: 250,
      chestType: "onRequest",
      chestCapacity: 500,
    })

    expect(write.create).toHaveBeenCalledWith(
      expect.objectContaining({
        commercialMode: "sale",
        rentalPrice: 0,
        salePrice: 30000,
        chestType: "onRequest",
        chestCapacity: 0,
      })
    )
  })

  test("le repère et la vue de la carte sont écrits tels quels, sans arrondi", async () => {
    write.create.mockResolvedValue(row)
    read.findById.mockResolvedValue(row)

    await PropertiesServicesImpl.create({ ...CREATE, mapView: MAP_VIEW })

    expect(write.create).toHaveBeenCalledWith(
      expect.objectContaining({ mapView: MAP_VIEW })
    )
  })

  test("ValidationError sans photo : ni lecture ni écriture", async () => {
    for (const dto of [
      { ...CREATE, photos: [] },
      { ...CREATE, name: "" },
      { ...CREATE, commercialMode: "sale" as const, salePrice: null },
    ]) {
      await expect(PropertiesServicesImpl.create(dto)).rejects.toBeInstanceOf(
        ValidationError
      )
    }
    expect(types.getById).not.toHaveBeenCalled()
    expect(write.create).not.toHaveBeenCalled()
    expect(photosService.attach).not.toHaveBeenCalled()
  })
})

describe("update", () => {
  test("applique la modification au bien entier et l'écrit en entier", async () => {
    read.findById.mockResolvedValue(row)
    write.update.mockResolvedValue({ ...row, isAvailable: false })

    const updated = await PropertiesServicesImpl.update("property-id", {
      isAvailable: false,
    })

    expect(write.update).toHaveBeenCalledWith(
      "property-id",
      expect.objectContaining({
        name: "Villa Vespucci Beach",
        chestCapacity: 250,
        mapView: MAP_VIEW,
        rentalPrice: 250,
        salePrice: 30000,
        isAvailable: false,
      })
    )
    expect(updated.isAvailable).toBe(false)
    expect(updated.photos).toEqual(photos)
  })

  test("sans toucher à la description, elle n'est pas réécrite : un document TipTap garde sa mise en forme", async () => {
    const rich = {
      type: "doc" as const,
      content: [
        {
          type: "heading",
          attrs: { level: 2 },
          content: [{ type: "text", text: "Coffres" }],
        },
      ],
    }
    read.findById.mockResolvedValue({ ...row, description: rich })
    write.update.mockResolvedValue({ ...row, isAvailable: false })

    await PropertiesServicesImpl.update("property-id", { isAvailable: false })

    expect(write.update.mock.calls[0]?.[1]).not.toHaveProperty("description")
  })

  test("une nouvelle description s'écrit en document TipTap", async () => {
    read.findById.mockResolvedValue(row)
    write.update.mockResolvedValue(row)

    await PropertiesServicesImpl.update("property-id", {
      description: "Villa rénovée",
    })

    expect(write.update).toHaveBeenCalledWith(
      "property-id",
      expect.objectContaining({ description: markdownToDoc("Villa rénovée") })
    )
  })

  test("passer en « vente » remet le loyer à 0", async () => {
    read.findById.mockResolvedValue(row)
    write.update.mockResolvedValue(row)

    await PropertiesServicesImpl.update("property-id", {
      commercialMode: "sale",
    })

    expect(write.update).toHaveBeenCalledWith(
      "property-id",
      expect.objectContaining({
        commercialMode: "sale",
        rentalPrice: 0,
        salePrice: 30000,
      })
    )
  })

  test("revenir à « location et vente » exige le prix qui était à 0 : ValidationError, aucune écriture", async () => {
    read.findById.mockResolvedValue({
      ...row,
      commercialMode: "sale",
      rentalPrice: 0,
    })

    await expect(
      PropertiesServicesImpl.update("property-id", { commercialMode: "both" })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(write.update).not.toHaveBeenCalled()

    write.update.mockResolvedValue(row)
    await PropertiesServicesImpl.update("property-id", {
      commercialMode: "both",
      rentalPrice: 120,
    })
    expect(write.update).toHaveBeenCalledWith(
      "property-id",
      expect.objectContaining({ rentalPrice: 120, salePrice: 30000 })
    )
  })

  test("« avec coffre » sans capacité est refusé ; sans coffre, la capacité repart à 0", async () => {
    read.findById.mockResolvedValue({
      ...row,
      chestType: "none",
      chestCapacity: 0,
    })
    await expect(
      PropertiesServicesImpl.update("property-id", { chestType: "chest" })
    ).rejects.toBeInstanceOf(ValidationError)

    read.findById.mockResolvedValue(row)
    write.update.mockResolvedValue(row)
    await PropertiesServicesImpl.update("property-id", { chestType: "none" })
    expect(write.update).toHaveBeenCalledWith(
      "property-id",
      expect.objectContaining({ chestType: "none", chestCapacity: 0 })
    )
  })

  test("le repère se retire avec `mapView: null`", async () => {
    read.findById.mockResolvedValue(row)
    write.update.mockResolvedValue({ ...row, mapView: null })

    await PropertiesServicesImpl.update("property-id", { mapView: null })

    expect(write.update).toHaveBeenCalledWith(
      "property-id",
      expect.objectContaining({ mapView: null })
    )
  })

  test("un type ou une catégorie inchangés ne sont pas revérifiés ; changés, ils le sont", async () => {
    read.findById.mockResolvedValue(row)
    write.update.mockResolvedValue(row)

    await PropertiesServicesImpl.update("property-id", { name: "Autre nom" })
    expect(types.getById).not.toHaveBeenCalled()
    expect(categories.getById).not.toHaveBeenCalled()

    await PropertiesServicesImpl.update("property-id", {
      typeId: "other-type",
    })
    expect(types.getById).toHaveBeenCalledWith("other-type")
    expect(categories.getById).not.toHaveBeenCalled()
  })

  test("un nouveau type ou une nouvelle catégorie inconnus : BadRequest, aucune écriture", async () => {
    read.findById.mockResolvedValue(row)
    types.getById.mockRejectedValue(new NotFound("introuvable"))
    await expect(
      PropertiesServicesImpl.update("property-id", { typeId: "inconnu" })
    ).rejects.toBeInstanceOf(BadRequest)

    categories.getById.mockRejectedValue(new NotFound("introuvable"))
    await expect(
      PropertiesServicesImpl.update("property-id", { categoryId: "inconnue" })
    ).rejects.toBeInstanceOf(BadRequest)
    expect(write.update).not.toHaveBeenCalled()
  })

  test("mettre en ligne un bien sans photo : Conflict, aucune écriture", async () => {
    read.findById.mockResolvedValue({ ...row, isOnline: false })
    photosService.list.mockResolvedValue([])
    await expect(
      PropertiesServicesImpl.update("property-id", { isOnline: true })
    ).rejects.toBeInstanceOf(Conflict)
    expect(write.update).not.toHaveBeenCalled()
  })

  test("mettre en ligne un bien qui a une couverture passe ; le mettre hors ligne n'exige rien", async () => {
    read.findById.mockResolvedValue({ ...row, isOnline: false })
    write.update.mockResolvedValue(row)
    await PropertiesServicesImpl.update("property-id", { isOnline: true })
    expect(write.update).toHaveBeenCalledTimes(1)

    photosService.list.mockResolvedValue([])
    read.findById.mockResolvedValue(row)
    write.update.mockResolvedValue({ ...row, isOnline: false })
    await PropertiesServicesImpl.update("property-id", { isOnline: false })
    expect(write.update).toHaveBeenCalledTimes(2)
  })

  test("NotFound si le bien n'existe pas ou est supprimé", async () => {
    read.findById.mockResolvedValue(null)
    await expect(
      PropertiesServicesImpl.update("nope", { name: "X" })
    ).rejects.toBeInstanceOf(NotFound)
    expect(write.update).not.toHaveBeenCalled()
  })

  test("NotFound si le bien disparaît entre la lecture et l'écriture", async () => {
    read.findById.mockResolvedValue(row)
    write.update.mockResolvedValue(null)
    await expect(
      PropertiesServicesImpl.update("property-id", { name: "X" })
    ).rejects.toBeInstanceOf(NotFound)
  })

  test("ValidationError sur une modification vide, un identifiant vide ou un champ invalide : aucune lecture", async () => {
    for (const [id, dto] of [
      ["property-id", {}],
      [" ", { name: "X" }],
      ["property-id", { tagline: "a".repeat(51) }],
      ["property-id", { name: "" }],
    ] as const) {
      await expect(
        PropertiesServicesImpl.update(id, dto)
      ).rejects.toBeInstanceOf(ValidationError)
    }
    expect(read.findById).not.toHaveBeenCalled()
    expect(write.update).not.toHaveBeenCalled()
  })

  test("sans `photos`, les photos ne bougent pas : aucune écriture côté photos", async () => {
    read.findById.mockResolvedValue(row)
    write.update.mockResolvedValue(row)

    const updated = await PropertiesServicesImpl.update("property-id", {
      name: "Autre nom",
    })

    expect(photosService.replace).not.toHaveBeenCalled()
    expect(updated.photos).toEqual(photos)
  })

  test("avec `photos`, la liste entière est posée par la feature des photos, dans l'ordre, et le bien rend ces photos", async () => {
    const posed: PropertyPhoto[] = [
      { id: "media-2", name: "salon.jpg", position: 1 },
      { id: "media-9", name: "cuisine.jpg", position: 2 },
    ]
    read.findById.mockResolvedValue(row)
    write.update.mockResolvedValue(row)
    photosService.replace.mockResolvedValue(posed)

    const updated = await PropertiesServicesImpl.update("property-id", {
      name: "Autre nom",
      // L'aperçu et le nom ne partent pas à la feature des photos : seuls les ids.
      photos: [
        { id: "media-2", name: "salon.jpg", url: "https://signed.test/x" },
        { id: "media-9" },
      ],
    })

    expect(photosService.replace).toHaveBeenCalledWith("property-id", {
      mediaIds: ["media-2", "media-9"],
    })
    expect(write.update.mock.calls[0][1]).not.toHaveProperty("photos")
    expect(updated.photos).toEqual(posed)
  })

  test("`photos` seul est une modification : les photos changent, le bien est réécrit tel quel", async () => {
    read.findById.mockResolvedValue(row)
    write.update.mockResolvedValue(row)

    await PropertiesServicesImpl.update("property-id", {
      photos: [{ id: "media-1" }],
    })

    expect(photosService.replace).toHaveBeenCalledTimes(1)
    expect(write.update).toHaveBeenCalledWith(
      "property-id",
      expect.objectContaining({ name: "Villa Vespucci Beach" })
    )
  })

  test("les photos se posent avant le reste : si elles sont refusées (média inconnu), le bien n'est pas modifié", async () => {
    read.findById.mockResolvedValue(row)
    photosService.replace.mockRejectedValue(new BadRequest("Média inconnu."))

    await expect(
      PropertiesServicesImpl.update("property-id", {
        name: "Autre nom",
        photos: [{ id: "media-9" }],
      })
    ).rejects.toBeInstanceOf(BadRequest)
    expect(write.update).not.toHaveBeenCalled()
  })

  test("une donnée du bien invalide est refusée avant de toucher aux photos", async () => {
    read.findById.mockResolvedValue(row)
    await expect(
      PropertiesServicesImpl.update("property-id", {
        chestType: "chest",
        chestCapacity: null,
        photos: [{ id: "media-9" }],
      })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(photosService.replace).not.toHaveBeenCalled()
    expect(write.update).not.toHaveBeenCalled()
  })

  test("mettre en ligne un bien sans photo mais en envoyant des photos passe : on compte celles qu'on envoie", async () => {
    read.findById.mockResolvedValue({ ...row, isOnline: false })
    photosService.list.mockResolvedValue([])
    write.update.mockResolvedValue(row)

    await PropertiesServicesImpl.update("property-id", {
      isOnline: true,
      photos: [{ id: "media-1" }],
    })

    expect(photosService.replace).toHaveBeenCalledTimes(1)
    expect(write.update).toHaveBeenCalledTimes(1)
  })

  test("ValidationError : `photos` vide. Ni lecture, ni écriture", async () => {
    await expect(
      PropertiesServicesImpl.update("property-id", { photos: [] })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(read.findById).not.toHaveBeenCalled()
    expect(photosService.replace).not.toHaveBeenCalled()
  })
})

describe("delete", () => {
  test("supprime le bien", async () => {
    read.findById.mockResolvedValue(row)
    write.delete.mockResolvedValue(true)
    await expect(
      PropertiesServicesImpl.delete("property-id")
    ).resolves.toBeUndefined()
    expect(write.delete).toHaveBeenCalledWith("property-id")
  })

  test("NotFound si le bien n'existe pas ou est déjà supprimé : aucune écriture", async () => {
    read.findById.mockResolvedValue(null)
    await expect(PropertiesServicesImpl.delete("nope")).rejects.toBeInstanceOf(
      NotFound
    )
    expect(write.delete).not.toHaveBeenCalled()
  })

  test("NotFound si le bien est supprimé entre la lecture et l'écriture : rien n'est journalisé", async () => {
    read.findById.mockResolvedValue(row)
    write.delete.mockResolvedValue(false)
    await expect(
      PropertiesServicesImpl.delete("property-id")
    ).rejects.toBeInstanceOf(NotFound)
    expect(audit.recordMany).not.toHaveBeenCalled()
  })

  test("ValidationError sur un identifiant vide : aucune écriture", async () => {
    await expect(PropertiesServicesImpl.delete("")).rejects.toBeInstanceOf(
      ValidationError
    )
    expect(write.delete).not.toHaveBeenCalled()
  })
})

describe("deleteMany", () => {
  test("résultat bien par bien : les supprimés en success, les autres en fail avec leur raison", async () => {
    write.deleteMany.mockResolvedValue(["a", "b"])
    expect(
      await PropertiesServicesImpl.deleteMany({ ids: ["a", "inconnu", "b"] })
    ).toEqual({
      success: ["a", "b"],
      fail: [{ id: "inconnu", reason: "Bien introuvable." }],
    })
  })

  test("un identifiant coché deux fois ne compte qu'une fois", async () => {
    write.deleteMany.mockResolvedValue(["a"])
    await PropertiesServicesImpl.deleteMany({ ids: ["a", "a"] })
    expect(write.deleteMany).toHaveBeenCalledWith(["a"])
  })

  test("tout est en échec si rien n'a été supprimé : la réponse reste un résultat, pas une erreur", async () => {
    write.deleteMany.mockResolvedValue([])
    expect(await PropertiesServicesImpl.deleteMany({ ids: ["x"] })).toEqual({
      success: [],
      fail: [{ id: "x", reason: "Bien introuvable." }],
    })
  })

  test("ValidationError sans identifiant ou avec trop d'identifiants : aucune écriture", async () => {
    await expect(
      PropertiesServicesImpl.deleteMany({ ids: [] })
    ).rejects.toBeInstanceOf(ValidationError)
    await expect(
      PropertiesServicesImpl.deleteMany({
        ids: Array.from({ length: 101 }, (_, index) => `id-${index}`),
      })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(write.deleteMany).not.toHaveBeenCalled()
  })
})

describe("setAvailableMany", () => {
  test("pose `isAvailable` sur les ids, en une seule requête, et rend le résultat bien par bien", async () => {
    write.updateManyFlags.mockResolvedValue(["a", "b"])
    expect(
      await PropertiesServicesImpl.setAvailableMany({
        ids: ["a", "inconnu", "b"],
        isAvailable: false,
      })
    ).toEqual({
      success: ["a", "b"],
      fail: [{ id: "inconnu", reason: "Bien introuvable." }],
    })
    expect(write.updateManyFlags).toHaveBeenCalledTimes(1)
    expect(write.updateManyFlags).toHaveBeenCalledWith(["a", "inconnu", "b"], {
      isAvailable: false,
    })
  })

  test("un identifiant coché deux fois ne compte qu'une fois ; rien de modifié : un résultat, pas une erreur", async () => {
    write.updateManyFlags.mockResolvedValue([])
    expect(
      await PropertiesServicesImpl.setAvailableMany({
        ids: ["x", "x"],
        isAvailable: true,
      })
    ).toEqual({
      success: [],
      fail: [{ id: "x", reason: "Bien introuvable." }],
    })
    expect(write.updateManyFlags).toHaveBeenCalledWith(["x"], {
      isAvailable: true,
    })
  })

  test("ValidationError sans identifiant ou sans valeur booléenne : aucune écriture", async () => {
    await expect(
      PropertiesServicesImpl.setAvailableMany({ ids: [], isAvailable: true })
    ).rejects.toBeInstanceOf(ValidationError)
    await expect(
      PropertiesServicesImpl.setAvailableMany({
        ids: ["a"],
        isAvailable: "oui" as never,
      })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(write.updateManyFlags).not.toHaveBeenCalled()
  })
})

describe("setOnlineMany", () => {
  const NO_PHOTO =
    "Ajoutez au moins une photo avant de mettre le bien en ligne."

  test("retirer du catalogue : une seule requête, sans regarder les photos", async () => {
    write.updateManyFlags.mockResolvedValue(["a", "b"])
    expect(
      await PropertiesServicesImpl.setOnlineMany({
        ids: ["a", "b"],
        isOnline: false,
      })
    ).toEqual({ success: ["a", "b"], fail: [] })
    expect(write.updateManyFlags).toHaveBeenCalledWith(["a", "b"], {
      isOnline: false,
    })
    expect(photosService.listMany).not.toHaveBeenCalled()
  })

  test("mettre en ligne : un bien hors ligne sans photo est refusé avec sa raison, les autres passent", async () => {
    photosService.listMany.mockResolvedValue({ a: photos, b: [] })
    read.findByIds.mockResolvedValue([{ ...row, id: "b", isOnline: false }])
    write.updateManyFlags.mockResolvedValue(["a"])

    expect(
      await PropertiesServicesImpl.setOnlineMany({
        ids: ["a", "b"],
        isOnline: true,
      })
    ).toEqual({ success: ["a"], fail: [{ id: "b", reason: NO_PHOTO }] })
    // Le refusé n'est pas envoyé à l'écriture.
    expect(write.updateManyFlags).toHaveBeenCalledWith(["a"], {
      isOnline: true,
    })
  })

  test("un bien déjà en ligne reste un succès, même sans photo", async () => {
    photosService.listMany.mockResolvedValue({})
    read.findByIds.mockResolvedValue([{ ...row, id: "a", isOnline: true }])
    write.updateManyFlags.mockResolvedValue(["a"])

    expect(
      await PropertiesServicesImpl.setOnlineMany({ ids: ["a"], isOnline: true })
    ).toEqual({ success: ["a"], fail: [] })
    expect(write.updateManyFlags).toHaveBeenCalledWith(["a"], {
      isOnline: true,
    })
  })

  test("un identifiant inconnu est « introuvable », pas « sans photo »", async () => {
    photosService.listMany.mockResolvedValue({ a: photos })
    read.findByIds.mockResolvedValue([])
    write.updateManyFlags.mockResolvedValue(["a"])

    expect(
      await PropertiesServicesImpl.setOnlineMany({
        ids: ["a", "inconnu"],
        isOnline: true,
      })
    ).toEqual({
      success: ["a"],
      fail: [{ id: "inconnu", reason: "Bien introuvable." }],
    })
  })

  test("les photos se lisent en une seule fois pour toute la sélection", async () => {
    photosService.listMany.mockResolvedValue({ a: photos, b: photos })
    write.updateManyFlags.mockResolvedValue(["a", "b"])
    await PropertiesServicesImpl.setOnlineMany({
      ids: ["a", "b"],
      isOnline: true,
    })
    expect(photosService.listMany).toHaveBeenCalledTimes(1)
    expect(photosService.listMany).toHaveBeenCalledWith(["a", "b"])
  })

  test("ValidationError sans identifiant : ni photos ni écriture", async () => {
    await expect(
      PropertiesServicesImpl.setOnlineMany({ ids: [], isOnline: true })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(photosService.listMany).not.toHaveBeenCalled()
    expect(write.updateManyFlags).not.toHaveBeenCalled()
  })
})

describe("catégorie obligatoire", () => {
  test("create sans catégorie (absente, vide ou nulle) : ValidationError, rien n'est vérifié ni écrit", async () => {
    const { categoryId: _category, ...withoutCategory } = CREATE
    await expect(
      PropertiesServicesImpl.create(withoutCategory as never)
    ).rejects.toBeInstanceOf(ValidationError)

    for (const categoryId of ["", "  ", null]) {
      await expect(
        PropertiesServicesImpl.create({ ...CREATE, categoryId } as never)
      ).rejects.toBeInstanceOf(ValidationError)
    }

    expect(categories.getById).not.toHaveBeenCalled()
    expect(write.create).not.toHaveBeenCalled()
  })

  test("create avec une catégorie la vérifie toujours", async () => {
    write.create.mockResolvedValue(row)
    await PropertiesServicesImpl.create(CREATE)
    expect(categories.getById).toHaveBeenCalledWith("category-id")
  })

  test("update avec `categoryId` vide ou nul : ValidationError, la catégorie n'est jamais retirée", async () => {
    read.findById.mockResolvedValue(row)

    for (const categoryId of [null, "", "  "]) {
      await expect(
        PropertiesServicesImpl.update("property-id", { categoryId } as never)
      ).rejects.toBeInstanceOf(ValidationError)
    }

    expect(write.update).not.toHaveBeenCalled()
  })

  test("update sans `categoryId` garde la catégorie du bien, sans la revérifier", async () => {
    read.findById.mockResolvedValue(row)
    write.update.mockResolvedValue(row)

    await PropertiesServicesImpl.update("property-id", { isAvailable: false })

    expect(write.update.mock.calls[0][1].categoryId).toBe("category-id")
    expect(categories.getById).not.toHaveBeenCalled()
  })

  test("update change la catégorie : elle est vérifiée, et refusée si inconnue", async () => {
    read.findById.mockResolvedValue(row)
    write.update.mockResolvedValue(row)

    await PropertiesServicesImpl.update("property-id", {
      categoryId: "autre-categorie",
    })
    expect(categories.getById).toHaveBeenCalledWith("autre-categorie")

    categories.getById.mockRejectedValue(new NotFound("Catégorie introuvable."))
    await expect(
      PropertiesServicesImpl.update("property-id", { categoryId: "inconnue" })
    ).rejects.toBeInstanceOf(BadRequest)
  })
})

describe("type et adresse facultatifs", () => {
  test("create sans type ni adresse : le bien s'écrit avec `typeId` et `address` nuls, et aucun type n'est vérifié", async () => {
    const {
      typeId: _type,
      address: _address,
      ...withoutTypeAndAddress
    } = CREATE
    write.create.mockResolvedValue({ ...row, typeId: null, address: null })

    const created = await PropertiesServicesImpl.create(withoutTypeAndAddress)

    expect(types.getById).not.toHaveBeenCalled()
    expect(write.create).toHaveBeenCalledWith(
      expect.objectContaining({ typeId: null, address: null })
    )
    expect(created.typeId).toBeNull()
    expect(created.address).toBeNull()
  })

  test("create avec un type ou une adresse vide ou nul : même résultat, sans vérification", async () => {
    write.create.mockResolvedValue({ ...row, typeId: null, address: null })

    for (const value of ["", "  ", null]) {
      await PropertiesServicesImpl.create({
        ...CREATE,
        typeId: value,
        address: value,
      })
    }

    expect(types.getById).not.toHaveBeenCalled()
    expect(write.create).toHaveBeenCalledTimes(3)
    for (const [data] of write.create.mock.calls) {
      expect(data.typeId).toBeNull()
      expect(data.address).toBeNull()
    }
  })

  test("create avec un type renseigné le vérifie toujours, l'adresse est rognée", async () => {
    write.create.mockResolvedValue(row)
    await PropertiesServicesImpl.create({ ...CREATE, address: "  12 Rue  " })
    expect(types.getById).toHaveBeenCalledWith("type-id")
    expect(write.create.mock.calls[0][0].address).toBe("12 Rue")
  })

  test("une adresse trop longue est refusée", async () => {
    await expect(
      PropertiesServicesImpl.create({ ...CREATE, address: "a".repeat(151) })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(write.create).not.toHaveBeenCalled()
  })

  test("un bien sans type ni adresse se lit tel quel : `typeId` et `address` nuls", async () => {
    read.findById.mockResolvedValue({ ...row, typeId: null, address: null })

    const property = await PropertiesServicesImpl.getById("property-id")

    expect(property.typeId).toBeNull()
    expect(property.address).toBeNull()
  })

  test("update avec `typeId` ou `address` nul (ou vide) les retire, sans vérifier de type", async () => {
    read.findById.mockResolvedValue(row)
    write.update.mockResolvedValue({ ...row, typeId: null, address: null })

    for (const value of [null, ""]) {
      await PropertiesServicesImpl.update("property-id", {
        typeId: value,
        address: value,
      })
    }

    expect(types.getById).not.toHaveBeenCalled()
    for (const [, data] of write.update.mock.calls) {
      expect(data.typeId).toBeNull()
      expect(data.address).toBeNull()
    }
  })

  test("update sans `typeId` ni `address` garde ce que le bien a, y compris leur absence", async () => {
    read.findById.mockResolvedValue(row)
    write.update.mockResolvedValue(row)
    await PropertiesServicesImpl.update("property-id", { isAvailable: false })
    expect(write.update.mock.calls[0][1].typeId).toBe("type-id")
    expect(write.update.mock.calls[0][1].address).toBe(
      "4 Vespucci Boulevard, Del Perro"
    )

    read.findById.mockResolvedValue({ ...row, typeId: null, address: null })
    write.update.mockResolvedValue({ ...row, typeId: null, address: null })
    await PropertiesServicesImpl.update("property-id", { isAvailable: false })
    expect(write.update.mock.calls[1][1].typeId).toBeNull()
    expect(write.update.mock.calls[1][1].address).toBeNull()
    expect(types.getById).not.toHaveBeenCalled()
  })

  test("update donne un type à un bien qui n'en avait pas : il est vérifié, et refusé si inconnu", async () => {
    read.findById.mockResolvedValue({ ...row, typeId: null })
    write.update.mockResolvedValue(row)

    await PropertiesServicesImpl.update("property-id", { typeId: "type-id" })
    expect(types.getById).toHaveBeenCalledWith("type-id")

    types.getById.mockRejectedValue(new NotFound("Type introuvable."))
    await expect(
      PropertiesServicesImpl.update("property-id", { typeId: "inconnu" })
    ).rejects.toBeInstanceOf(BadRequest)
  })
})

// Le journal d'audit (`decisions/historique-des-actions.md`) : chaque écriture réussie laisse une ligne ; un refus, un échec ou une
// modification sans effet n'en laissent aucune. `changes` et `values` sont les vraies fonctions : on lit ce que le journal écrirait.
describe("journal d'audit", () => {
  const rowOf = (id: string, overrides: Partial<PropertiesSqlInfer> = {}) => ({
    ...row,
    id,
    name: `Bien ${id}`,
    ...overrides,
  })

  describe("create", () => {
    test("écrit property.created : l'auteur, le nom figé, l'adresse cherchable et la saisie, références nommées", async () => {
      write.create.mockResolvedValue(row)
      await PropertiesServicesImpl.create(CREATE)

      expect(read.findReferenceNames).toHaveBeenCalledWith(
        ["type-id"],
        ["category-id"]
      )
      expect(audit.record).toHaveBeenCalledTimes(1)
      expect(audit.record).toHaveBeenCalledWith({
        authorId: EMPLOYEE_ID,
        action: "property.created",
        targetId: "property-id",
        targetLabel: "Villa Vespucci Beach",
        searchTerms: ["4 Vespucci Boulevard, Del Perro"],
        data: {
          input: {
            name: "Villa Vespucci Beach",
            typeId: { id: "type-id", label: "Villa" },
            categoryId: { id: "category-id", label: "Luxe" },
            tagline: "Villa pieds dans l'eau",
            description: "Grande terrasse.",
            address: "4 Vespucci Boulevard, Del Perro",
            mapView: MAP_VIEW,
            commercialMode: "both",
            rentalPrice: 250,
            salePrice: 30000,
            isFurnished: true,
            chestType: "chest",
            chestCapacity: 250,
            isOnline: true,
            isAvailable: true,
            photos: [
              { id: "media-1", name: "facade.jpg" },
              { id: "media-2", name: "salon.jpg" },
            ],
          },
        },
      })
    })

    test("une location n'écrit pas de prix de vente, un bien sans coffre pas de capacité, un bien sans type pas de type", async () => {
      write.create.mockResolvedValue(
        rowOf("property-id", {
          commercialMode: "rental",
          salePrice: 0,
          chestType: "none",
          chestCapacity: 0,
          typeId: null,
        })
      )
      await PropertiesServicesImpl.create(CREATE)
      const input = audit.record.mock.calls[0][0].data?.input
      expect(input).toMatchObject({ rentalPrice: 250, chestType: "none" })
      expect(input).not.toHaveProperty("salePrice")
      expect(input).not.toHaveProperty("chestCapacity")
      expect(input).not.toHaveProperty("typeId")
    })

    test("un nom de type introuvable laisse l'identifiant tenir lieu de libellé", async () => {
      write.create.mockResolvedValue(row)
      read.findReferenceNames.mockResolvedValue({ types: [], categories: [] })
      await PropertiesServicesImpl.create(CREATE)
      expect(audit.record.mock.calls[0][0].data?.input).toMatchObject({
        typeId: { id: "type-id", label: "type-id" },
        categoryId: { id: "category-id", label: "category-id" },
      })
    })

    test("si les photos ne s'ajoutent pas, le bien n'est pas gardé et rien n'est journalisé", async () => {
      write.create.mockResolvedValue(row)
      photosService.attach.mockRejectedValue(new BadRequest("média inconnu"))
      await expect(
        PropertiesServicesImpl.create(CREATE)
      ).rejects.toBeInstanceOf(BadRequest)
      expect(audit.record).not.toHaveBeenCalled()
    })

    test("une panne de préparation du journal ne défait pas la création", async () => {
      const consoleError = vi
        .spyOn(console, "error")
        .mockImplementation(() => undefined)
      write.create.mockResolvedValue(row)
      read.findReferenceNames.mockRejectedValue(new Error("base indisponible"))
      await expect(PropertiesServicesImpl.create(CREATE)).resolves.toEqual(
        property
      )
      expect(write.delete).not.toHaveBeenCalled()
      expect(audit.record).not.toHaveBeenCalled()
      expect(consoleError).toHaveBeenCalled()
      consoleError.mockRestore()
    })

    test("une saisie refusée n'écrit rien", async () => {
      await expect(
        PropertiesServicesImpl.create({ ...CREATE, name: "" })
      ).rejects.toBeInstanceOf(ValidationError)
      expect(audit.record).not.toHaveBeenCalled()
    })
  })

  describe("update", () => {
    test("écrit property.updated avec l'ancien et le nouveau de chaque champ modifié, dans l'ordre du catalogue", async () => {
      read.findById.mockResolvedValue(row)
      write.update.mockResolvedValue({
        ...row,
        tagline: "Villa face à la mer",
        salePrice: 35000,
      })
      await PropertiesServicesImpl.update("property-id", {
        salePrice: 35000,
        tagline: "Villa face à la mer",
      })
      expect(audit.record).toHaveBeenCalledTimes(1)
      expect(audit.record).toHaveBeenCalledWith({
        authorId: EMPLOYEE_ID,
        action: "property.updated",
        targetId: "property-id",
        targetLabel: "Villa Vespucci Beach",
        searchTerms: ["4 Vespucci Boulevard, Del Perro"],
        data: {
          changes: [
            {
              field: "tagline",
              from: "Villa pieds dans l'eau",
              to: "Villa face à la mer",
            },
            { field: "salePrice", from: 30000, to: 35000 },
          ],
        },
      })
    })

    test("un changement de type ou de catégorie garde les deux noms, l'ancien et le nouveau", async () => {
      read.findById.mockResolvedValue(row)
      write.update.mockResolvedValue({ ...row, typeId: "type-2" })
      read.findReferenceNames.mockResolvedValue({
        types: [
          { id: "type-id", name: "Villa" },
          { id: "type-2", name: "Penthouse" },
        ],
        categories: [{ id: "category-id", name: "Luxe" }],
      })
      await PropertiesServicesImpl.update("property-id", { typeId: "type-2" })
      expect(audit.record.mock.calls[0][0].data?.changes).toEqual([
        {
          field: "typeId",
          from: { id: "type-id", label: "Villa" },
          to: { id: "type-2", label: "Penthouse" },
        },
      ])
    })

    test("la description : le nombre de caractères et les blocs retirés et ajoutés, jamais le JSON TipTap", async () => {
      read.findById.mockResolvedValue(row)
      write.update.mockResolvedValue({
        ...row,
        description: markdownToDoc("Grande terrasse.\n\nPiscine chauffée."),
      })
      await PropertiesServicesImpl.update("property-id", {
        description: "Grande terrasse.\n\nPiscine chauffée.",
      })
      const [change] = audit.record.mock.calls[0][0].data?.changes ?? []
      expect(change).toEqual({
        field: "description",
        chars: { from: 16, to: 34 },
        removed: [],
        added: ["Piscine chauffée."],
      })
    })

    test("les photos : celles qui entrent et celles qui sortent, l'ordre n'est pas une modification", async () => {
      read.findById.mockResolvedValue(row)
      photosService.replace.mockResolvedValue([
        { id: "media-2", name: "salon.jpg", position: 1 },
        { id: "media-3", name: "cuisine.jpg", position: 2 },
      ])
      write.update.mockResolvedValue(row)
      await PropertiesServicesImpl.update("property-id", {
        photos: [{ id: "media-2" }, { id: "media-3" }],
      })
      expect(audit.record.mock.calls[0][0].data?.changes).toEqual([
        {
          field: "photos",
          added: [{ id: "media-3", name: "cuisine.jpg" }],
          removed: [{ id: "media-1", name: "facade.jpg" }],
        },
      ])
    })

    test("réordonner les photos sans en changer n'écrit aucune ligne", async () => {
      read.findById.mockResolvedValue(row)
      photosService.replace.mockResolvedValue([photos[1], photos[0]])
      write.update.mockResolvedValue(row)
      await PropertiesServicesImpl.update("property-id", {
        photos: [{ id: "media-2" }, { id: "media-1" }],
      })
      expect(audit.record).not.toHaveBeenCalled()
    })

    test("changer de mode écrit aussi le prix que le service remet à zéro, comme « aucun prix »", async () => {
      read.findById.mockResolvedValue(row)
      write.update.mockResolvedValue({
        ...row,
        commercialMode: "rental",
        salePrice: 0,
      })
      await PropertiesServicesImpl.update("property-id", {
        commercialMode: "rental",
      })
      expect(audit.record.mock.calls[0][0].data?.changes).toEqual([
        { field: "commercialMode", from: "both", to: "rental" },
        { field: "salePrice", from: 30000, to: null },
      ])
    })

    test("un bien renommé garde son ancien nom parmi les termes de recherche", async () => {
      read.findById.mockResolvedValue(row)
      write.update.mockResolvedValue({ ...row, name: "Villa Rénovée" })
      await PropertiesServicesImpl.update("property-id", {
        name: "Villa Rénovée",
      })
      expect(audit.record.mock.calls[0][0]).toMatchObject({
        targetLabel: "Villa Rénovée",
        searchTerms: [
          "4 Vespucci Boulevard, Del Perro",
          "Villa Vespucci Beach",
        ],
      })
    })

    test("l'interrupteur « Disponible » s'écrit de même, avec l'auteur de la permission de disponibilité", async () => {
      read.findById.mockResolvedValue(row)
      write.update.mockResolvedValue({ ...row, isAvailable: false })
      await PropertiesServicesImpl.update("property-id", {
        isAvailable: false,
      })
      expect(audit.record).toHaveBeenCalledWith(
        expect.objectContaining({
          authorId: EMPLOYEE_ID,
          action: "property.updated",
          data: {
            changes: [{ field: "isAvailable", from: true, to: false }],
          },
        })
      )
    })

    test("renvoyer les mêmes valeurs n'écrit aucune ligne", async () => {
      read.findById.mockResolvedValue(row)
      write.update.mockResolvedValue(row)
      await PropertiesServicesImpl.update("property-id", {
        name: " Villa Vespucci Beach ",
        isAvailable: true,
      })
      expect(audit.record).not.toHaveBeenCalled()
    })

    test("une description réécrite à l'identique n'est pas une modification", async () => {
      read.findById.mockResolvedValue(row)
      write.update.mockResolvedValue(row)
      await PropertiesServicesImpl.update("property-id", {
        description: "Grande terrasse.\n\n\n",
      })
      expect(audit.record).not.toHaveBeenCalled()
    })

    test("un bien introuvable : rien n'est journalisé", async () => {
      read.findById.mockResolvedValue(null)
      await expect(
        PropertiesServicesImpl.update("nope", { isAvailable: false })
      ).rejects.toBeInstanceOf(NotFound)
      expect(audit.record).not.toHaveBeenCalled()
    })
  })

  describe("delete", () => {
    test("écrit property.deleted avec l'instantané du bien, photos comprises", async () => {
      read.findById.mockResolvedValue(row)
      write.delete.mockResolvedValue(true)
      await PropertiesServicesImpl.delete("property-id")

      expect(photosService.uncheckedList).toHaveBeenCalledWith("property-id")
      expect(audit.recordMany).toHaveBeenCalledTimes(1)
      const [event] = audit.recordMany.mock.calls[0][0]
      expect(event).toMatchObject({
        authorId: EMPLOYEE_ID,
        action: "property.deleted",
        targetId: "property-id",
        targetLabel: "Villa Vespucci Beach",
        searchTerms: ["4 Vespucci Boulevard, Del Perro"],
      })
      expect(event.data?.snapshot).toMatchObject({
        name: "Villa Vespucci Beach",
        typeId: { id: "type-id", label: "Villa" },
        description: "Grande terrasse.",
        photos: [
          { id: "media-1", name: "facade.jpg" },
          { id: "media-2", name: "salon.jpg" },
        ],
      })
    })
  })

  describe("deleteMany", () => {
    test("une ligne par bien réellement supprimé, dans l'ordre de la demande, avec ses propres photos", async () => {
      read.findByIds.mockResolvedValue([rowOf("c"), rowOf("a"), rowOf("b")])
      write.deleteMany.mockResolvedValue(["c", "a"])
      photosService.uncheckedList.mockImplementation(async (id: string) => [
        { id: `media-of-${id}`, name: `${id}.jpg`, position: 1 },
      ])
      await PropertiesServicesImpl.deleteMany({ ids: ["a", "b", "c", "d"] })

      expect(read.findByIds).toHaveBeenCalledWith(["a", "b", "c", "d"])
      const events = audit.recordMany.mock.calls[0][0]
      expect(events.map((event) => event.targetId)).toEqual(["a", "c"])
      expect(events[0]).toMatchObject({
        authorId: EMPLOYEE_ID,
        action: "property.deleted",
        targetLabel: "Bien a",
        data: { snapshot: { photos: [{ id: "media-of-a", name: "a.jpg" }] } },
      })
    })

    test("aucun bien supprimé : aucune ligne", async () => {
      read.findByIds.mockResolvedValue([rowOf("a")])
      write.deleteMany.mockResolvedValue([])
      await PropertiesServicesImpl.deleteMany({ ids: ["a"] })
      expect(audit.recordMany).not.toHaveBeenCalled()
    })
  })

  describe("setAvailableMany", () => {
    test("une ligne par bien dont la disponibilité change ; un bien déjà dans cet état n'en a pas", async () => {
      read.findByIds.mockResolvedValue([
        rowOf("a", { isAvailable: true }),
        rowOf("b", { isAvailable: false }),
      ])
      write.updateManyFlags.mockResolvedValue(["a", "b"])
      await PropertiesServicesImpl.setAvailableMany({
        ids: ["a", "b"],
        isAvailable: false,
      })
      const events = audit.recordMany.mock.calls[0][0]
      expect(events).toHaveLength(1)
      expect(events[0]).toMatchObject({
        authorId: EMPLOYEE_ID,
        action: "property.updated",
        targetId: "a",
        data: { changes: [{ field: "isAvailable", from: true, to: false }] },
      })
    })
  })

  describe("setOnlineMany", () => {
    test("mise hors ligne : une ligne par bien qui l'était", async () => {
      read.findByIds.mockResolvedValue([
        rowOf("a", { isOnline: true }),
        rowOf("b", { isOnline: false }),
      ])
      write.updateManyFlags.mockResolvedValue(["a", "b"])
      await PropertiesServicesImpl.setOnlineMany({
        ids: ["a", "b"],
        isOnline: false,
      })
      const events = audit.recordMany.mock.calls[0][0]
      expect(events.map((event) => event.targetId)).toEqual(["a"])
      expect(events[0].data?.changes).toEqual([
        { field: "isOnline", from: true, to: false },
      ])
    })

    test("mise en ligne : seuls les biens réellement passés en ligne ont une ligne, ni le refusé (sans photo) ni celui qui l'était déjà", async () => {
      const rows = [
        rowOf("a", { isOnline: false }),
        rowOf("b", { isOnline: true }),
        rowOf("c", { isOnline: false }),
      ]
      read.findByIds.mockResolvedValue(rows)
      photosService.listMany.mockResolvedValue({ a: photos, b: photos })
      write.updateManyFlags.mockResolvedValue(["a", "b"])
      await PropertiesServicesImpl.setOnlineMany({
        ids: ["a", "b", "c"],
        isOnline: true,
      })
      const events = audit.recordMany.mock.calls[0][0]
      expect(events.map((event) => event.targetId)).toEqual(["a"])
      expect(events[0].data?.changes).toEqual([
        { field: "isOnline", from: false, to: true },
      ])
    })
  })

  test("sans permission, rien n'est lu ni journalisé", async () => {
    accounts.requirePermission.mockRejectedValue(new ForbiddenError("property"))
    await expect(
      PropertiesServicesImpl.deleteMany({ ids: ["a"] })
    ).rejects.toBeInstanceOf(ForbiddenError)
    expect(read.findByIds).not.toHaveBeenCalled()
    expect(audit.recordMany).not.toHaveBeenCalled()
  })
})
