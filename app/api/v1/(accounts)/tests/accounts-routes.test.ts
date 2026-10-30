// @vitest-environment node
import { NextRequest } from "next/server"
import { beforeEach, describe, expect, test, vi } from "vitest"
import { z } from "zod"

import { AccountsServicesImpl } from "@/features/accounts/services"
import {
  ERROR_REASON,
  ForbiddenError,
  UnauthenticatedError,
  ValidationError,
} from "@/lib/errors"

import { GET } from "../accounts/route"

vi.mock("@/features/accounts/services", () => ({
  AccountsServicesImpl: { collections: vi.fn() },
}))

const accounts = vi.mocked(AccountsServicesImpl)

const request = (path: string) =>
  new NextRequest(`http://localhost/api/v1/${path}`)

beforeEach(() => {
  vi.resetAllMocks()
  vi.spyOn(console, "error").mockImplementation(() => {})
})

describe("GET /accounts", () => {
  test("relaie la query string telle quelle (du texte) et rend la page : 200", async () => {
    const page = { items: [], total: 0, page: 2, pageSize: 15, pageCount: 0 }
    accounts.collections.mockResolvedValue(page)

    const response = await GET(
      request("accounts?page=2&pageSize=15&status=suspended&roleIds=a,b")
    )

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(page)
    expect(accounts.collections).toHaveBeenCalledWith({
      page: "2",
      pageSize: "15",
      status: "suspended",
      roleIds: "a,b",
    })
  })

  test("une query invalide : 400 avec le message du champ", async () => {
    const result = z.object({ status: z.enum(["active"]) }).safeParse({
      status: "archived",
    })
    if (result.success) throw new Error("le schéma aurait dû refuser")
    accounts.collections.mockRejectedValue(new ValidationError(result.error))

    const response = await GET(request("accounts?status=archived"))

    expect(response.status).toBe(400)
    expect((await response.json()).reason).toBe(ERROR_REASON.validation)
  })

  test("sans `account:read` : 403 ; sans session : 401", async () => {
    accounts.collections.mockRejectedValue(new ForbiddenError("account:read"))
    expect((await GET(request("accounts"))).status).toBe(403)

    accounts.collections.mockRejectedValue(new UnauthenticatedError())
    expect((await GET(request("accounts"))).status).toBe(401)
  })
})
