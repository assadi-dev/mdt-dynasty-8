import { afterEach, describe, expect, test, vi } from "vitest"

import {
  BadRequest,
  Conflict,
  Forbidden,
  NotFound,
} from "@/core/http/http-errors"

import {
  changeEmployeeRoleApi,
  checkEmployeeLoginApi,
  fetchEmployeeCollectionApi,
  liftEmployeeApi,
  liftEmployeesApi,
  removeEmployeeApi,
  removeEmployeesApi,
  suspendEmployeeApi,
  suspendEmployeesApi,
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
      zones: [],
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

describe("suspendEmployeeApi", () => {
  const end = new Date("2026-10-31T00:00:00.000Z")

  test("POST le motif et les dates sur la sous-route de l'employé : l'id dans l'URL (encodé), les dates en ISO", async () => {
    const fetchSpy = respond(page.items[0])
    const employee = await suspendEmployeeApi("e/1", {
      reason: "Absences répétées",
      endedAt: end,
    })
    expect(employee.id).toBe("e1")
    const [url, init] = fetchSpy.mock.calls[0]
    expect(url).toBe("/api/v1/employee/e%2F1/suspend")
    expect(init).toMatchObject({
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        reason: "Absences répétées",
        endedAt: "2026-10-31T00:00:00.000Z",
      }),
    })
  })

  test("une durée indéterminée part avec `endedAt: null`", async () => {
    const fetchSpy = respond(page.items[0])
    await suspendEmployeeApi("e1", { reason: "Enquête", endedAt: null })
    expect(fetchSpy.mock.calls[0][1]).toMatchObject({
      body: JSON.stringify({ reason: "Enquête", endedAt: null }),
    })
  })

  test("un conflit (déjà suspendu, sa propre fiche) ou un refus de rang devient une erreur typée", async () => {
    respond({ message: "Déjà suspendu.", reason: "conflict" }, 409)
    await expect(
      suspendEmployeeApi("e1", { reason: "x", endedAt: null })
    ).rejects.toBeInstanceOf(Conflict)
    respond({ message: "Rang.", reason: "forbidden" }, 403)
    await expect(
      suspendEmployeeApi("e1", { reason: "x", endedAt: null })
    ).rejects.toBeInstanceOf(Forbidden)
  })
})

describe("suspendEmployeesApi", () => {
  test("POST la sélection et la suspension dans un même corps sur la collection, rend { success, fail }", async () => {
    const result = {
      success: ["a"],
      fail: [{ id: "b", reason: "Cet employé est déjà suspendu." }],
    }
    const fetchSpy = respond(result)
    await expect(
      suspendEmployeesApi(["a", "b"], {
        reason: "Absences répétées",
        startedAt: new Date("2026-10-20T00:00:00.000Z"),
        endedAt: null,
      })
    ).resolves.toEqual(result)
    const [url, init] = fetchSpy.mock.calls[0]
    expect(url).toBe("/api/v1/employees/suspend")
    expect(init).toMatchObject({
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ids: ["a", "b"],
        reason: "Absences répétées",
        startedAt: "2026-10-20T00:00:00.000Z",
        endedAt: null,
      }),
    })
  })

  test("un échec partiel ne lève pas ; une demande refusée lève", async () => {
    respond({ success: [], fail: [{ id: "a", reason: "Introuvable." }] })
    await expect(
      suspendEmployeesApi(["a"], { reason: "x", endedAt: null })
    ).resolves.toMatchObject({ success: [] })
    respond({ message: "Accès refusé.", reason: "forbidden" }, 403)
    await expect(
      suspendEmployeesApi(["a"], { reason: "x", endedAt: null })
    ).rejects.toBeInstanceOf(Forbidden)
  })

  test("une réponse qui n'a pas la forme attendue est refusée", async () => {
    respond({ success: "a" })
    await expect(
      suspendEmployeesApi(["a"], { reason: "x", endedAt: null })
    ).rejects.toThrow()
  })
})

describe("au-delà de 100 employés cochés", () => {
  test("la demande part par lots, avec les mêmes réglages, et rend un seul résultat", async () => {
    const ids = Array.from({ length: 150 }, (_, index) => `e${index}`)
    const sent: { ids: string[]; reason: string }[] = []
    vi.spyOn(globalThis, "fetch").mockImplementation(async (_url, init) => {
      const body = JSON.parse(String(init?.body))
      sent.push(body)
      return new Response(JSON.stringify({ success: body.ids, fail: [] }), {
        headers: { "Content-Type": "application/json" },
      })
    })

    await expect(
      suspendEmployeesApi(ids, { reason: "Congés", endedAt: null })
    ).resolves.toEqual({ success: ids, fail: [] })

    expect(sent.map((body) => body.ids.length)).toEqual([100, 50])
    expect(sent.map((body) => body.reason)).toEqual(["Congés", "Congés"])
  })
})

describe("liftEmployeeApi", () => {
  test("POST sans corps sur la sous-route de l'employé : l'id dans l'URL (encodé)", async () => {
    const fetchSpy = respond(page.items[0])
    const employee = await liftEmployeeApi("e/1")
    expect(employee.id).toBe("e1")
    const [url, init] = fetchSpy.mock.calls[0]
    expect(url).toBe("/api/v1/employee/e%2F1/lift")
    expect(init).toMatchObject({ method: "POST" })
    expect(init).not.toHaveProperty("body")
  })

  test("un employé pas suspendu (409) ou un rang supérieur (403) devient une erreur typée", async () => {
    respond({ message: "Pas suspendu.", reason: "conflict" }, 409)
    await expect(liftEmployeeApi("e1")).rejects.toBeInstanceOf(Conflict)
    respond({ message: "Rang.", reason: "forbidden" }, 403)
    await expect(liftEmployeeApi("e1")).rejects.toBeInstanceOf(Forbidden)
  })
})

describe("liftEmployeesApi", () => {
  test("POST les ids dans le corps sur la collection, rend { success, fail }", async () => {
    const result = {
      success: ["a"],
      fail: [{ id: "b", reason: "Cet employé n'est pas suspendu." }],
    }
    const fetchSpy = respond(result)
    await expect(liftEmployeesApi(["a", "b"])).resolves.toEqual(result)
    const [url, init] = fetchSpy.mock.calls[0]
    expect(url).toBe("/api/v1/employees/lift")
    expect(init).toMatchObject({
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: ["a", "b"] }),
    })
  })

  test("un échec partiel ne lève pas ; une demande refusée lève ; une réponse invalide est refusée", async () => {
    respond({ success: [], fail: [{ id: "a", reason: "Introuvable." }] })
    await expect(liftEmployeesApi(["a"])).resolves.toMatchObject({
      success: [],
    })
    respond({ message: "Accès refusé.", reason: "forbidden" }, 403)
    await expect(liftEmployeesApi(["a"])).rejects.toBeInstanceOf(Forbidden)
    respond({ success: "a" })
    await expect(liftEmployeesApi(["a"])).rejects.toThrow()
  })
})

describe("checkEmployeeLoginApi", () => {
  test("lit l'identifiant en query string (encodé) et rend l'email qu'il donnerait", async () => {
    const fetchSpy = respond({ email: "marc.dupont@dynasty8.us" })
    const controller = new AbortController()

    const result = await checkEmployeeLoginApi("marc.dupont", controller.signal)

    const [url, init] = fetchSpy.mock.calls[0]
    expect(url).toBe("/api/v1/employees/check-login?login=marc.dupont")
    // Une lecture : ni méthode d'écriture, ni corps ; le signal annule la requête.
    expect(init).toEqual({ signal: controller.signal })
    expect(result).toEqual({ email: "marc.dupont@dynasty8.us" })
  })

  test("un identifiant à caractères spéciaux est encodé, il ne casse pas l'URL", async () => {
    const fetchSpy = respond({ email: "x" })
    await checkEmployeeLoginApi("a&b=c d")
    expect(fetchSpy.mock.calls[0][0]).toBe(
      "/api/v1/employees/check-login?login=a%26b%3Dc+d"
    )
  })

  test("sans identifiant : la route seule, c'est le serveur qui le réclame", async () => {
    const fetchSpy = respond({ email: "x" })
    await checkEmployeeLoginApi("")
    expect(fetchSpy.mock.calls[0][0]).toBe("/api/v1/employees/check-login")
  })

  test("identifiant déjà pris (409) : une erreur typée avec le message de l'API", async () => {
    respond({ message: "Cet email est déjà utilisé.", reason: "conflict" }, 409)
    const error = await checkEmployeeLoginApi("marc.dupont").catch((e) => e)
    expect(error).toBeInstanceOf(Conflict)
    expect(error.message).toBe("Cet email est déjà utilisé.")
  })

  test("identifiant invalide (400) et droits manquants (403) : des erreurs typées", async () => {
    respond({ message: "Identifiant trop long.", reason: "bad_request" }, 400)
    await expect(checkEmployeeLoginApi("x")).rejects.toBeInstanceOf(BadRequest)

    respond({ message: "Accès refusé.", reason: "forbidden" }, 403)
    await expect(checkEmployeeLoginApi("x")).rejects.toBeInstanceOf(Forbidden)
  })

  test("une réponse qui n'a pas la forme attendue est refusée", async () => {
    respond({ available: true })
    await expect(checkEmployeeLoginApi("marc.dupont")).rejects.toThrow()
  })
})
