import { afterEach, describe, expect, test, vi } from "vitest"

import { Conflict, Forbidden, NotFound } from "@/core/http/http-errors"

import {
  createPropertyCategoryApi,
  removePropertyCategoriesApi,
  removePropertyCategoryApi,
  setPropertyCategoriesVisibilityApi,
  updatePropertyCategoryApi,
} from "../services/property-categories.api"
import {
  createPropertyTypeApi,
  removePropertyTypeApi,
  removePropertyTypesApi,
  setPropertyTypesVisibilityApi,
  updatePropertyTypeApi,
} from "../services/property-types.api"

const type = {
  id: "t1",
  name: "Appartement",
  isVisible: true,
  createdAt: "2026-10-01T10:00:00.000Z",
  updatedAt: "2026-10-02T10:00:00.000Z",
}
const category = {
  id: "c1",
  name: "Coup de cœur",
  isVisible: true,
  createdAt: "2026-10-01T10:00:00.000Z",
  updatedAt: "2026-10-02T10:00:00.000Z",
}

const respond = (body: unknown, status = 200) =>
  vi.spyOn(globalThis, "fetch").mockResolvedValue(
    new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    })
  )
const respondEmpty = () =>
  vi
    .spyOn(globalThis, "fetch")
    .mockResolvedValue(new Response(null, { status: 204 }))

afterEach(() => {
  vi.restoreAllMocks()
})

describe("types de biens", () => {
  test("createPropertyTypeApi : POST /property-type avec le corps JSON, relit les dates", async () => {
    const fetchSpy = respond(type, 201)
    const created = await createPropertyTypeApi({
      name: "Appartement",
      isVisible: true,
    })
    const [url, init] = fetchSpy.mock.calls[0]
    expect(url).toBe("/api/v1/property-type")
    expect(init).toMatchObject({ method: "POST" })
    expect(JSON.parse(init?.body as string)).toEqual({
      name: "Appartement",
      isVisible: true,
    })
    expect(created.createdAt).toBeInstanceOf(Date)
  })

  test("createPropertyTypeApi : un nom déjà pris lève Conflict", async () => {
    respond({ message: "Un type de bien porte déjà ce nom." }, 409)
    await expect(
      createPropertyTypeApi({ name: "Appartement" })
    ).rejects.toBeInstanceOf(Conflict)
  })

  test("updatePropertyTypeApi : PATCH /property-type/[id], l'id part dans l'URL", async () => {
    const fetchSpy = respond({ ...type, isVisible: false })
    await updatePropertyTypeApi("t 1", { isVisible: false })
    const [url, init] = fetchSpy.mock.calls[0]
    expect(url).toBe("/api/v1/property-type/t%201")
    expect(init).toMatchObject({ method: "PATCH" })
    expect(JSON.parse(init?.body as string)).toEqual({ isVisible: false })
  })

  test("updatePropertyTypeApi : un type introuvable lève NotFound", async () => {
    respond({ message: "Type de bien introuvable." }, 404)
    await expect(
      updatePropertyTypeApi("nope", { name: "X" })
    ).rejects.toBeInstanceOf(NotFound)
  })

  test("removePropertyTypeApi : DELETE /property-type/[id], sans corps (204)", async () => {
    const fetchSpy = respondEmpty()
    await expect(removePropertyTypeApi("t1")).resolves.toBeUndefined()
    const [url, init] = fetchSpy.mock.calls[0]
    expect(url).toBe("/api/v1/property-type/t1")
    expect(init).toMatchObject({ method: "DELETE" })
  })

  test("removePropertyTypesApi : DELETE /property-types avec les ids, résultat type par type", async () => {
    const result = {
      success: ["a"],
      fail: [{ id: "b", reason: "Type de bien introuvable." }],
    }
    const fetchSpy = respond(result)
    await expect(removePropertyTypesApi(["a", "b"])).resolves.toEqual(result)
    const [url, init] = fetchSpy.mock.calls[0]
    expect(url).toBe("/api/v1/property-types")
    expect(init).toMatchObject({ method: "DELETE" })
    expect(JSON.parse(init?.body as string)).toEqual({ ids: ["a", "b"] })
  })

  test("setPropertyTypesVisibilityApi : POST /property-types/visibility avec les ids et la valeur", async () => {
    const result = {
      success: ["a"],
      fail: [{ id: "b", reason: "Type de bien introuvable." }],
    }
    const fetchSpy = respond(result)
    await expect(
      setPropertyTypesVisibilityApi(["a", "b"], false)
    ).resolves.toEqual(result)
    const [url, init] = fetchSpy.mock.calls[0]
    expect(url).toBe("/api/v1/property-types/visibility")
    expect(init).toMatchObject({ method: "POST" })
    expect(JSON.parse(init?.body as string)).toEqual({
      ids: ["a", "b"],
      isVisible: false,
    })
  })

  test("setPropertyTypesVisibilityApi : une demande refusée lève Forbidden", async () => {
    respond({ message: "Interdit." }, 403)
    await expect(
      setPropertyTypesVisibilityApi(["a"], true)
    ).rejects.toBeInstanceOf(Forbidden)
  })

  test("removePropertyTypesApi : une demande refusée lève Forbidden", async () => {
    respond({ message: "Interdit." }, 403)
    await expect(removePropertyTypesApi(["a"])).rejects.toBeInstanceOf(
      Forbidden
    )
  })
})

describe("catégories de biens", () => {
  test("createPropertyCategoryApi : POST /property-category avec le corps JSON", async () => {
    const fetchSpy = respond(category, 201)
    const created = await createPropertyCategoryApi({ name: "Coup de cœur" })
    const [url, init] = fetchSpy.mock.calls[0]
    expect(url).toBe("/api/v1/property-category")
    expect(init).toMatchObject({ method: "POST" })
    expect(JSON.parse(init?.body as string)).toEqual({ name: "Coup de cœur" })
    expect(created.updatedAt).toBeInstanceOf(Date)
  })

  test("createPropertyCategoryApi : un nom déjà pris lève Conflict", async () => {
    respond({ message: "Une catégorie de bien porte déjà ce nom." }, 409)
    await expect(
      createPropertyCategoryApi({ name: "Coup de cœur" })
    ).rejects.toBeInstanceOf(Conflict)
  })

  test("updatePropertyCategoryApi : PATCH /property-category/[id], l'id part dans l'URL", async () => {
    const fetchSpy = respond({ ...category, name: "Luxe" })
    await updatePropertyCategoryApi("c 1", { name: "Luxe" })
    const [url, init] = fetchSpy.mock.calls[0]
    expect(url).toBe("/api/v1/property-category/c%201")
    expect(init).toMatchObject({ method: "PATCH" })
    expect(JSON.parse(init?.body as string)).toEqual({ name: "Luxe" })
  })

  test("updatePropertyCategoryApi : la visibilité seule se modifie", async () => {
    const fetchSpy = respond({ ...category, isVisible: false })
    const updated = await updatePropertyCategoryApi("c1", { isVisible: false })
    const [, init] = fetchSpy.mock.calls[0]
    expect(JSON.parse(init?.body as string)).toEqual({ isVisible: false })
    expect(updated.isVisible).toBe(false)
  })

  test("setPropertyCategoriesVisibilityApi : POST /property-categories/visibility avec les ids et la valeur", async () => {
    const result = {
      success: ["a"],
      fail: [{ id: "b", reason: "Catégorie de bien introuvable." }],
    }
    const fetchSpy = respond(result)
    await expect(
      setPropertyCategoriesVisibilityApi(["a", "b"], false)
    ).resolves.toEqual(result)
    const [url, init] = fetchSpy.mock.calls[0]
    expect(url).toBe("/api/v1/property-categories/visibility")
    expect(init).toMatchObject({ method: "POST" })
    expect(JSON.parse(init?.body as string)).toEqual({
      ids: ["a", "b"],
      isVisible: false,
    })
  })

  test("setPropertyCategoriesVisibilityApi : une demande refusée lève Forbidden", async () => {
    respond({ message: "Interdit." }, 403)
    await expect(
      setPropertyCategoriesVisibilityApi(["a"], true)
    ).rejects.toBeInstanceOf(Forbidden)
  })

  test("removePropertyCategoryApi : DELETE /property-category/[id], sans corps (204)", async () => {
    const fetchSpy = respondEmpty()
    await expect(removePropertyCategoryApi("c1")).resolves.toBeUndefined()
    const [url, init] = fetchSpy.mock.calls[0]
    expect(url).toBe("/api/v1/property-category/c1")
    expect(init).toMatchObject({ method: "DELETE" })
  })

  test("removePropertyCategoriesApi : DELETE /property-categories avec les ids", async () => {
    const result = { success: ["a", "b"], fail: [] }
    const fetchSpy = respond(result)
    await expect(removePropertyCategoriesApi(["a", "b"])).resolves.toEqual(
      result
    )
    const [url, init] = fetchSpy.mock.calls[0]
    expect(url).toBe("/api/v1/property-categories")
    expect(init).toMatchObject({ method: "DELETE" })
    expect(JSON.parse(init?.body as string)).toEqual({ ids: ["a", "b"] })
  })
})
