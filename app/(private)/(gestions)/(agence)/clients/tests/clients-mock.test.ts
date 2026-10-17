// @vitest-environment node
import { beforeEach, describe, expect, test } from "vitest"

import { NotFound } from "@/core/http/http-errors"
import { ValidationError } from "@/lib/errors"

import { ClientsMock } from "../mocks/clients.mock"

beforeEach(() => {
  ClientsMock.reset()
})

describe("list", () => {
  test("sans paramètre : première page de 25, les plus récents d'abord", async () => {
    const page = await ClientsMock.list()
    expect(page).toMatchObject({
      total: 37,
      page: 1,
      pageSize: 25,
      pageCount: 2,
    })
    expect(page.items).toHaveLength(25)
    const times = page.items.map((client) => client.createdAt.getTime())
    expect(times).toEqual([...times].sort((a, b) => b - a))
  })

  test("trie par nom, dans les deux sens, et pagine", async () => {
    const asc = await ClientsMock.list({
      orderBy: "lastName",
      orderDirection: "asc",
      pageSize: 3,
    })
    expect(asc.items.map((client) => client.lastName)).toEqual([
      "André",
      "Bernard",
      "Blanc",
    ])
    const desc = await ClientsMock.list({
      orderBy: "lastName",
      orderDirection: "desc",
      pageSize: 2,
      page: 19,
    })
    expect(desc.items.map((client) => client.lastName)).toEqual(["André"])
    expect(desc.pageCount).toBe(19)
  })

  test("cherche chaque mot dans le prénom, le nom ou le téléphone, sans tenir compte de la casse", async () => {
    const byName = await ClientsMock.list({ search: "DOMINIC weston" })
    expect(byName.items.map((client) => client.id)).toEqual(["mock-client-001"])
    expect((await ClientsMock.list({ search: "555-0187" })).total).toBe(1)
    expect((await ClientsMock.list({ search: "jean zzz" })).total).toBe(0)
  })

  test("filtre par genre et par statut", async () => {
    expect((await ClientsMock.list({ isDead: true })).total).toBe(3)
    expect((await ClientsMock.list({ isDead: false })).total).toBe(34)
    const women = await ClientsMock.list({ gender: "female", pageSize: 100 })
    expect(women.items.every((client) => client.gender === "female")).toBe(true)
  })

  test("accepte les paramètres en texte, refuse les invalides", async () => {
    expect(
      (await ClientsMock.list({ page: "2", pageSize: "10", isDead: "false" }))
        .page
    ).toBe(2)
    await expect(ClientsMock.list({ pageSize: 1000 })).rejects.toBeInstanceOf(
      ValidationError
    )
  })

  test("renvoie des copies : modifier le résultat ne change pas les données", async () => {
    const page = await ClientsMock.list({ pageSize: 1 })
    page.items[0].firstName = "Modifié"
    expect(
      (await ClientsMock.list({ pageSize: 1 })).items[0].firstName
    ).not.toBe("Modifié")
  })
})

describe("get / create / update / remove", () => {
  test("get : un client, ou NotFound", async () => {
    expect((await ClientsMock.get("mock-client-001")).lastName).toBe("Weston")
    await expect(ClientsMock.get("nope")).rejects.toBeInstanceOf(NotFound)
  })

  test("create : ajoute en tête de liste, avec les valeurs par défaut", async () => {
    const created = await ClientsMock.create({
      firstName: " Zed ",
      lastName: "Aaron",
      gender: "male",
    })
    expect(created).toMatchObject({
      firstName: "Zed",
      phone: "",
      isDead: false,
    })
    expect((await ClientsMock.list()).total).toBe(38)
    expect((await ClientsMock.list()).items[0].id).toBe(created.id)
  })

  test("create : refuse une saisie invalide avec le message du champ", async () => {
    await expect(
      ClientsMock.create({ firstName: "", lastName: "A", gender: "male" })
    ).rejects.toMatchObject({ message: "Saisissez le prénom.", code: 400 })
  })

  test("update : ne change que les champs envoyés", async () => {
    const before = await ClientsMock.get("mock-client-001")
    const after = await ClientsMock.update("mock-client-001", { isDead: true })
    expect(after).toMatchObject({
      isDead: true,
      firstName: before.firstName,
      phone: before.phone,
    })
    expect(after.updatedAt.getTime()).toBeGreaterThanOrEqual(
      before.updatedAt.getTime()
    )
  })

  test("update : NotFound, ou ValidationError sur une modification vide", async () => {
    await expect(
      ClientsMock.update("nope", { isDead: true })
    ).rejects.toBeInstanceOf(NotFound)
    await expect(
      ClientsMock.update("mock-client-001", {})
    ).rejects.toBeInstanceOf(ValidationError)
  })

  test("remove : supprime, puis NotFound", async () => {
    await ClientsMock.remove("mock-client-001")
    expect((await ClientsMock.list()).total).toBe(36)
    await expect(ClientsMock.remove("mock-client-001")).rejects.toBeInstanceOf(
      NotFound
    )
  })
})

describe("removeMany", () => {
  test("résultat client par client, dans l'ordre de la demande", async () => {
    expect(
      await ClientsMock.removeMany({
        ids: ["mock-client-002", "inconnu", "mock-client-001"],
      })
    ).toEqual({
      success: ["mock-client-002", "mock-client-001"],
      fail: [{ id: "inconnu", reason: "Client introuvable." }],
    })
    expect((await ClientsMock.list()).total).toBe(35)
  })

  test("une sélection vide est refusée", async () => {
    await expect(ClientsMock.removeMany({ ids: [] })).rejects.toBeInstanceOf(
      ValidationError
    )
  })
})
