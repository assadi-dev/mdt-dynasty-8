import { afterEach, describe, expect, test, vi } from "vitest"

import { Conflict, Forbidden, NotFound } from "@/core/http/http-errors"

import {
  changeEmployeeRoleApi,
  fetchEmployeeCollectionApi,
  removeEmployeeApi,
  removeEmployeesApi,
  updateEmployeeApi,
} from "../services/employees.api"

const page = {
  items: [
    {
      id: "e1",
      firstName: "Dominic",
      lastName: "Weston",
      gender: "male",
      birthDate: "",
      phone: "",
      iban: "",
      sectors: [],
      photoId: null,
      photoUrl: null,
      account: null,
      createdAt: "2026-10-01T10:00:00.000Z",
      updatedAt: "2026-10-02T10:00:00.000Z",
    },
  ],
  total: 1,
  page: 1,
  pageSize: 15,
  pageCount: 1,
}

const respond = (body: unknown, status = 200) =>
  vi.spyOn(globalThis, "fetch").mockResolvedValue(
    new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    })
  )

afterEach(() => {
  vi.restoreAllMocks()
})

describe("fetchEmployeeCollectionApi", () => {
  test("envoie les paramètres en query string et relit les dates", async () => {
    const fetchSpy = respond(page)
    const result = await fetchEmployeeCollectionApi({
      page: 2,
      pageSize: 15,
      search: "",
      orderBy: "lastName",
      orderDirection: "asc",
    })
    const [url] = fetchSpy.mock.calls[0]
    // La recherche vide est omise : l'API applique son défaut.
    expect(url).toBe(
      "/api/v1/employees?page=2&pageSize=15&orderBy=lastName&orderDirection=asc"
    )
    expect(result.items[0].createdAt).toBeInstanceOf(Date)
  })

  test("sans paramètre : la collection seule", async () => {
    const fetchSpy = respond(page)
    await fetchEmployeeCollectionApi()
    expect(fetchSpy.mock.calls[0][0]).toBe("/api/v1/employees")
  })

  test("un refus de l'API devient une erreur typée", async () => {
    respond({ message: "Accès refusé.", reason: "forbidden" }, 403)
    await expect(fetchEmployeeCollectionApi()).rejects.toBeInstanceOf(Forbidden)
  })
})

describe("updateEmployeeApi", () => {
  test("PATCH l'employé : l'id dans l'URL (encodé), les champs modifiés dans le corps", async () => {
    const fetchSpy = respond(page.items[0])
    const result = await updateEmployeeApi("e/1", { phone: "555-0000" })
    const [url, init] = fetchSpy.mock.calls[0]
    expect(url).toBe("/api/v1/employee/e%2F1")
    expect(init).toMatchObject({
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone: "555-0000" }),
    })
    // Les dates sont relues.
    expect(result.updatedAt).toBeInstanceOf(Date)
  })

  test("un refus de l'API devient une erreur typée", async () => {
    respond({ message: "Accès refusé.", reason: "forbidden" }, 403)
    await expect(
      updateEmployeeApi("e1", { phone: "555-0000" })
    ).rejects.toBeInstanceOf(Forbidden)
  })
})

describe("changeEmployeeRoleApi", () => {
  test("POST le grade sur la sous-route de l'employé", async () => {
    const fetchSpy = respond(page.items[0])
    await changeEmployeeRoleApi("e1", { roleId: "r6" })
    const [url, init] = fetchSpy.mock.calls[0]
    expect(url).toBe("/api/v1/employee/e1/role")
    expect(init).toMatchObject({
      method: "POST",
      body: JSON.stringify({ roleId: "r6" }),
    })
  })

  test("un conflit (sa propre fiche, dernier Admin) devient une erreur typée", async () => {
    respond({ message: "Impossible.", reason: "conflict" }, 409)
    await expect(
      changeEmployeeRoleApi("e1", { roleId: "r6" })
    ).rejects.toBeInstanceOf(Conflict)
  })
})

describe("removeEmployeeApi", () => {
  test("DELETE l'employé : l'id dans l'URL (encodé), réponse 204 sans corps", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(null, { status: 204 }))
    await expect(removeEmployeeApi("e/1")).resolves.toBeUndefined()
    const [url, init] = fetchSpy.mock.calls[0]
    expect(url).toBe("/api/v1/employee/e%2F1")
    expect(init).toMatchObject({ method: "DELETE" })
  })

  test("un refus de l'API devient une erreur typée (404, 409)", async () => {
    respond({ message: "Employé introuvable.", reason: "not_found" }, 404)
    await expect(removeEmployeeApi("e1")).rejects.toBeInstanceOf(NotFound)
    respond({ message: "Dernier Admin.", reason: "conflict" }, 409)
    await expect(removeEmployeeApi("e1")).rejects.toBeInstanceOf(Conflict)
  })
})

describe("removeEmployeesApi", () => {
  test("DELETE la collection avec les ids dans le corps, rend { success, fail }", async () => {
    const result = {
      success: ["a"],
      fail: [{ id: "b", reason: "Employé introuvable." }],
    }
    const fetchSpy = respond(result)
    await expect(removeEmployeesApi(["a", "b"])).resolves.toEqual(result)
    const [url, init] = fetchSpy.mock.calls[0]
    expect(url).toBe("/api/v1/employees")
    expect(init).toMatchObject({
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: ["a", "b"] }),
    })
  })

  test("un échec partiel ne lève pas ; une demande refusée lève", async () => {
    respond({ success: [], fail: [{ id: "a", reason: "Introuvable." }] })
    await expect(removeEmployeesApi(["a"])).resolves.toMatchObject({
      success: [],
    })
    respond({ message: "Accès refusé.", reason: "forbidden" }, 403)
    await expect(removeEmployeesApi(["a"])).rejects.toBeInstanceOf(Forbidden)
  })

  test("une réponse qui n'a pas la forme attendue est refusée", async () => {
    respond({ success: "a" })
    await expect(removeEmployeesApi(["a"])).rejects.toThrow()
  })
})
