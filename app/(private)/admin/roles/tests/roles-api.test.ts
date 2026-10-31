import { afterEach, describe, expect, test, vi } from "vitest"

import { Conflict, Forbidden, NotFound } from "@/core/http/http-errors"

import {
  createRoleApi,
  fetchRoleCollectionApi,
  fetchRoleMembersApi,
  removeRoleApi,
  updateRoleApi,
} from "../services/roles.api"

const role = {
  id: "manager",
  name: "Manager",
  level: 2,
  kind: "custom",
  permissions: ["client:read"],
  memberCount: 2,
  editable: true,
}

const respond = (body: unknown, status = 200) =>
  vi.spyOn(globalThis, "fetch").mockResolvedValue(
    new Response(body === null ? null : JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    })
  )

afterEach(() => {
  vi.restoreAllMocks()
})

describe("fetchRoleCollectionApi", () => {
  test("lit la liste des rôles au pluriel", async () => {
    const spy = respond([role])
    expect(await fetchRoleCollectionApi()).toEqual([role])
    expect(spy).toHaveBeenCalledWith("/api/v1/roles", { signal: undefined })
  })

  test("refuse une réponse qui n'est pas un rôle", async () => {
    respond([{ id: "x" }])
    await expect(fetchRoleCollectionApi()).rejects.toThrow()
  })

  test("lève l'erreur typée de l'API (403)", async () => {
    respond({ message: "Permission manquante : role:read." }, 403)
    await expect(fetchRoleCollectionApi()).rejects.toBeInstanceOf(Forbidden)
  })
})

describe("fetchRoleMembersApi", () => {
  test("lit les membres du rôle, l'id encodé dans l'URL", async () => {
    const spy = respond([{ id: "e1", firstName: "Leon", lastName: "Bad" }])
    expect(await fetchRoleMembersApi("a/b")).toEqual([
      { id: "e1", firstName: "Leon", lastName: "Bad" },
    ])
    expect(spy).toHaveBeenCalledWith("/api/v1/role/a%2Fb/members", {
      signal: undefined,
    })
  })
})

describe("createRoleApi", () => {
  test("poste le corps en JSON au singulier", async () => {
    const spy = respond(role, 201)
    const body = { name: "Manager", afterRoleId: "patron" }
    expect(await createRoleApi(body)).toEqual(role)
    expect(spy).toHaveBeenCalledWith("/api/v1/role", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
  })

  test("409 quand le nom est pris", async () => {
    respond({ message: "Un rôle porte déjà ce nom." }, 409)
    await expect(
      createRoleApi({ name: "Manager", afterRoleId: "patron" })
    ).rejects.toBeInstanceOf(Conflict)
  })
})

describe("updateRoleApi", () => {
  test("l'id part dans l'URL, jamais dans le corps", async () => {
    const spy = respond(role)
    await updateRoleApi("manager", { permissions: ["client:read"] })
    expect(spy).toHaveBeenCalledWith("/api/v1/role/manager", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ permissions: ["client:read"] }),
    })
  })
})

describe("removeRoleApi", () => {
  test("envoie le rôle d'accueil en query string et ne lit pas de corps (204)", async () => {
    const spy = respond(null, 204)
    await expect(
      removeRoleApi("manager", { reassignToId: "agent" })
    ).resolves.toBeUndefined()
    expect(spy).toHaveBeenCalledWith(
      "/api/v1/role/manager?reassignToId=agent",
      {
        method: "DELETE",
      }
    )
  })

  test("sans rôle d'accueil, pas de query string", async () => {
    const spy = respond(null, 204)
    await removeRoleApi("manager")
    expect(spy).toHaveBeenCalledWith("/api/v1/role/manager", {
      method: "DELETE",
    })
  })

  test("404 quand le rôle n'existe plus", async () => {
    respond({ message: "Rôle introuvable." }, 404)
    await expect(removeRoleApi("absent")).rejects.toBeInstanceOf(NotFound)
  })
})
