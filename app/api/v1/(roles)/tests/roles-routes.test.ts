// @vitest-environment node
import { NextRequest } from "next/server"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { Conflict } from "@/core/http/http-errors"
import { RolesServicesImpl } from "@/features/roles/services"
import { ERROR_REASON, ForbiddenError } from "@/lib/errors"

import { POST } from "../role/route"
import { DELETE, PATCH } from "../role/[id]/route"
import { GET as GET_MEMBERS } from "../role/[id]/members/route"
import { GET } from "../roles/route"

vi.mock("@/features/roles/services", () => ({
  RolesServicesImpl: {
    collections: vi.fn(),
    members: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}))

const roles = vi.mocked(RolesServicesImpl)

const item = {
  id: "role-id",
  name: "Manager",
  level: 2,
  kind: "custom" as const,
  permissions: ["client:read" as const],
  memberCount: 2,
  editable: true,
}

const request = (
  path: string,
  init?: ConstructorParameters<typeof NextRequest>[1]
) => new NextRequest(`http://localhost/api/v1/${path}`, init)

const json = (method: string, body: string) => ({
  method,
  body,
  headers: { "Content-Type": "application/json" },
})

const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

beforeEach(() => {
  vi.resetAllMocks()
  vi.spyOn(console, "error").mockImplementation(() => {})
})

describe("GET /roles", () => {
  test("renvoie la liste des rôles", async () => {
    roles.collections.mockResolvedValue([item])
    const response = await GET()
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual([item])
  })

  test("403 avec une raison stable sans la permission", async () => {
    roles.collections.mockRejectedValue(new ForbiddenError("role:read"))
    const response = await GET()
    expect(response.status).toBe(403)
    expect((await response.json()).reason).toBe(ERROR_REASON.forbidden)
  })
})

describe("POST /role", () => {
  test("passe le corps au service et répond 201", async () => {
    roles.create.mockResolvedValue(item)
    const body = { name: "Manager", afterRoleId: "patron" }
    const response = await POST(
      request("role", json("POST", JSON.stringify(body)))
    )
    expect(roles.create).toHaveBeenCalledWith(body)
    expect(response.status).toBe(201)
    expect(await response.json()).toEqual(item)
  })

  test("409 quand le nom est déjà pris", async () => {
    roles.create.mockRejectedValue(new Conflict("Un rôle porte déjà ce nom."))
    const response = await POST(
      request("role", json("POST", '{"name":"Manager","afterRoleId":"x"}'))
    )
    expect(response.status).toBe(409)
  })
})

describe("PATCH /role/[id]", () => {
  test("passe l'id de l'URL et le corps au service", async () => {
    roles.update.mockResolvedValue(item)
    const response = await PATCH(
      request("role/role-id", json("PATCH", '{"permissions":["client:read"]}')),
      ctx("role-id")
    )
    expect(roles.update).toHaveBeenCalledWith("role-id", {
      permissions: ["client:read"],
    })
    expect(response.status).toBe(200)
  })
})

describe("DELETE /role/[id]", () => {
  test("appelle le service avec l'id seul et répond 204", async () => {
    const response = await DELETE(
      request("role/role-id", { method: "DELETE" }),
      ctx("role-id")
    )
    expect(roles.delete).toHaveBeenCalledWith("role-id")
    expect(response.status).toBe(204)
  })

  test("répond 409 quand des membres ont encore le rôle", async () => {
    roles.delete.mockRejectedValue(new Conflict("Ce rôle a encore 2 membres."))
    const response = await DELETE(
      request("role/role-id", { method: "DELETE" }),
      ctx("role-id")
    )
    expect(response.status).toBe(409)
  })
})

describe("GET /role/[id]/members", () => {
  test("renvoie les membres du rôle", async () => {
    const members = [{ id: "e1", firstName: "Leon", lastName: "Bad" }]
    roles.members.mockResolvedValue(members)
    const response = await GET_MEMBERS(
      request("role/role-id/members"),
      ctx("role-id")
    )
    expect(roles.members).toHaveBeenCalledWith("role-id")
    expect(await response.json()).toEqual(members)
  })
})
