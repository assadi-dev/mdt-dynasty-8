// @vitest-environment node
import { NextRequest } from "next/server"
import { beforeEach, describe, expect, test, vi } from "vitest"
import { z } from "zod"

import {
  BadRequest,
  Conflict,
  Forbidden,
  NotFound,
} from "@/core/http/http-errors"
import { EmployeesServicesImpl } from "@/features/employees/services"
import {
  ERROR_REASON,
  ForbiddenError,
  UnauthenticatedError,
  ValidationError,
} from "@/lib/errors"

import { POST } from "../employee/route"
import {
  DELETE as DELETE_ONE,
  GET as GET_ONE,
  PATCH,
} from "../employee/[id]/route"
import { POST as POST_LIFT } from "../employee/[id]/lift/route"
import { POST as POST_PASSWORD } from "../employee/[id]/password/route"
import { PATCH as PATCH_PHOTO } from "../employee/[id]/photo/route"
import { POST as POST_REVOKE_SESSIONS } from "../employee/[id]/revoke-sessions/route"
import { POST as POST_ROLE } from "../employee/[id]/role/route"
import { POST as POST_SUSPEND } from "../employee/[id]/suspend/route"
import { GET as GET_CHECK_LOGIN } from "../employees/check-login/route"
import { GET as GET_GRADES } from "../employees/grades/route"
import { GET as GET_TEAM } from "../employees/team/route"
import { DELETE, GET } from "../employees/route"
import { POST as POST_LIFT_MANY } from "../employees/lift/route"
import { POST as POST_SUSPEND_MANY } from "../employees/suspend/route"
import { POST as POST_ROLE_MANY } from "../employees/role/route"
import { POST as POST_ZONES_MANY } from "../employees/zones/route"
import { POST as POST_REVOKE_ALL } from "../employees/revoke-all-sessions/route"
import { POST as POST_REVOKE_MANY } from "../employees/revoke-sessions/route"

vi.mock("@/features/employees/services", () => ({
  EmployeesServicesImpl: {
    getById: vi.fn(),
    collections: vi.fn(),
    team: vi.fn(),
    grades: vi.fn(),
    checkLogin: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    changeRole: vi.fn(),
    changeRoleMany: vi.fn(),
    setZonesMany: vi.fn(),
    changePassword: vi.fn(),
    revokeSessions: vi.fn(),
    revokeSessionsMany: vi.fn(),
    revokeAllSessions: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
    suspend: vi.fn(),
    suspendMany: vi.fn(),
    lift: vi.fn(),
    liftMany: vi.fn(),
    updatePhoto: vi.fn(),
  },
}))

const employees = vi.mocked(EmployeesServicesImpl)

const employee = {
  id: "employee-id",
  firstName: "Dominic",
  lastName: "Weston",
  gender: "male",
  birthDate: "",
  phone: "555-0101",
  iban: "ASSADI",
  sectors: ["Vinewood"],
  zones: [],
  photoId: null,
  account: {
    id: "user-id",
    email: "dominic.weston@dynasty8.us",
    suspended: false,
    role: { id: "role-id", name: "Agent", level: 4, kind: "custom" },
  },
  createdAt: new Date("2026-10-01T10:00:00Z"),
  updatedAt: new Date("2026-10-02T09:00:00Z"),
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

describe("GET /employees", () => {
  test("passe la query string au service, en texte, et renvoie la page", async () => {
    employees.collections.mockResolvedValue({
      items: [employee],
      total: 1,
      page: 2,
      pageSize: 15,
      pageCount: 1,
    } as never)

    const response = await GET(
      request(
        "employees?page=2&pageSize=15&search=weston&orderBy=lastName&orderDirection=asc&status=suspended&roleIds=r1,r2"
      )
    )

    expect(employees.collections).toHaveBeenCalledWith({
      page: "2",
      pageSize: "15",
      search: "weston",
      orderBy: "lastName",
      orderDirection: "asc",
      status: "suspended",
      roleIds: "r1,r2",
    })
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      total: 1,
      page: 2,
      items: [{ id: "employee-id" }],
    })
  })

  test("sans query string : appel sans paramètre", async () => {
    employees.collections.mockResolvedValue({} as never)
    await GET(request("employees"))
    expect(employees.collections).toHaveBeenCalledWith({})
  })

  test("sans session : 401", async () => {
    employees.collections.mockRejectedValue(new UnauthenticatedError())
    const response = await GET(request("employees"))
    expect(response.status).toBe(401)
  })

  test("sans `employee:read` : 403 et sa reason", async () => {
    employees.collections.mockRejectedValue(new ForbiddenError("employee:read"))
    const response = await GET(request("employees"))
    expect(response.status).toBe(403)
    expect(await response.json()).toMatchObject({
      reason: ERROR_REASON.forbidden,
    })
  })

  test("un paramètre invalide refusé par le service répond 400", async () => {
    employees.collections.mockRejectedValue(
      new ValidationError(z.number().safeParse("x").error!)
    )
    expect((await GET(request("employees?orderBy=iban"))).status).toBe(400)
  })
})

describe("GET /employees/team", () => {
  test("passe la query string au service, en texte, et renvoie la page", async () => {
    employees.team.mockResolvedValue({
      items: [{ id: "employee-id", firstName: "Dominic" }],
      total: 1,
      page: 2,
      pageSize: 15,
      pageCount: 1,
    } as never)

    const response = await GET_TEAM(
      request(
        "employees/team?page=2&pageSize=15&search=weston&orderBy=rank&orderDirection=asc"
      )
    )

    expect(employees.team).toHaveBeenCalledWith({
      page: "2",
      pageSize: "15",
      search: "weston",
      orderBy: "rank",
      orderDirection: "asc",
    })
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      total: 1,
      page: 2,
      items: [{ id: "employee-id" }],
    })
  })

  test("sans query string : appel sans paramètre", async () => {
    employees.team.mockResolvedValue({} as never)
    await GET_TEAM(request("employees/team"))
    expect(employees.team).toHaveBeenCalledWith({})
  })

  test("sans session : 401", async () => {
    employees.team.mockRejectedValue(new UnauthenticatedError())
    expect((await GET_TEAM(request("employees/team"))).status).toBe(401)
  })

  test("un paramètre invalide refusé par le service répond 400", async () => {
    employees.team.mockRejectedValue(
      new ValidationError(z.number().safeParse("x").error!)
    )
    expect(
      (await GET_TEAM(request("employees/team?orderBy=iban"))).status
    ).toBe(400)
  })
})

describe("GET /employees/check-login", () => {
  test("passe l'identifiant au service, en texte, et renvoie l'email qu'il donnerait", async () => {
    employees.checkLogin.mockResolvedValue({
      email: "marc.dupont@dynasty8.us",
    })

    const response = await GET_CHECK_LOGIN(
      request("employees/check-login?login=marc.dupont")
    )

    expect(employees.checkLogin).toHaveBeenCalledWith({ login: "marc.dupont" })
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ email: "marc.dupont@dynasty8.us" })
  })

  test("sans paramètre : appel sans identifiant, le service le refuse", async () => {
    employees.checkLogin.mockResolvedValue({ email: "" })
    await GET_CHECK_LOGIN(request("employees/check-login"))
    expect(employees.checkLogin).toHaveBeenCalledWith({})
  })

  test("identifiant déjà pris : 409 et son message", async () => {
    employees.checkLogin.mockRejectedValue(
      new Conflict("Cet email est déjà utilisé.")
    )
    const response = await GET_CHECK_LOGIN(
      request("employees/check-login?login=marc.dupont")
    )
    expect(response.status).toBe(409)
    expect(await response.json()).toMatchObject({
      message: "Cet email est déjà utilisé.",
    })
  })

  test("identifiant invalide : 400", async () => {
    employees.checkLogin.mockRejectedValue(
      new ValidationError(z.number().safeParse("x").error!)
    )
    expect(
      (await GET_CHECK_LOGIN(request("employees/check-login?login=a b"))).status
    ).toBe(400)
  })

  test("sans session : 401 ; sans les droits de la création : 403", async () => {
    employees.checkLogin.mockRejectedValueOnce(new UnauthenticatedError())
    expect(
      (await GET_CHECK_LOGIN(request("employees/check-login?login=x"))).status
    ).toBe(401)

    employees.checkLogin.mockRejectedValueOnce(
      new ForbiddenError("account:create")
    )
    const response = await GET_CHECK_LOGIN(
      request("employees/check-login?login=x")
    )
    expect(response.status).toBe(403)
    expect(await response.json()).toMatchObject({
      reason: ERROR_REASON.forbidden,
    })
  })
})

describe("GET /employees/grades", () => {
  test("renvoie les grades", async () => {
    const grades = [{ id: "r1", name: "Patron", level: 2, kind: "default" }]
    employees.grades.mockResolvedValue(grades as never)
    const response = await GET_GRADES()
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(grades)
  })

  test("sans `employee:read` : 403", async () => {
    employees.grades.mockRejectedValue(new ForbiddenError("employee:read"))
    expect((await GET_GRADES()).status).toBe(403)
  })
})

describe("POST /employee", () => {
  const body = {
    firstName: "Dominic",
    lastName: "Weston",
    gender: "male",
    phone: "555-0101",
    roleId: "role-id",
  }

  test("crée l'employé et son compte, répond 201 avec le mot de passe temporaire", async () => {
    employees.create.mockResolvedValue({
      employee,
      temporaryPassword: "Temp-1234-abcd",
    } as never)

    const response = await POST(
      request("employee", json("POST", JSON.stringify(body)))
    )

    expect(employees.create).toHaveBeenCalledWith(body)
    expect(response.status).toBe(201)
    expect(await response.json()).toMatchObject({
      employee: { id: "employee-id" },
      temporaryPassword: "Temp-1234-abcd",
    })
  })

  test("un identifiant déjà pris répond 409", async () => {
    employees.create.mockRejectedValue(
      new Conflict("Cet identifiant est déjà utilisé.")
    )
    const response = await POST(
      request("employee", json("POST", JSON.stringify(body)))
    )
    expect(response.status).toBe(409)
    expect(await response.json()).toMatchObject({
      message: "Cet identifiant est déjà utilisé.",
    })
  })

  test("une validation refusée répond 400", async () => {
    employees.create.mockRejectedValue(
      new ValidationError(z.number().safeParse("x").error!)
    )
    const response = await POST(request("employee", json("POST", "{}")))
    expect(response.status).toBe(400)
  })

  test("un corps qui n'est pas un objet JSON répond 400, sans appeler le service", async () => {
    for (const invalid of ["pas du json", "[1]", ""]) {
      const response = await POST(request("employee", json("POST", invalid)))
      expect(response.status).toBe(400)
    }
    expect(employees.create).not.toHaveBeenCalled()
  })
})

describe("GET /employee/[id]", () => {
  test("renvoie l'employé", async () => {
    employees.getById.mockResolvedValue(employee as never)
    const response = await GET_ONE(
      request("employee/employee-id"),
      ctx("employee-id")
    )
    expect(employees.getById).toHaveBeenCalledWith("employee-id")
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ id: "employee-id" })
  })

  test("employé inconnu : 404", async () => {
    employees.getById.mockRejectedValue(new NotFound("Employé introuvable."))
    const response = await GET_ONE(request("employee/nope"), ctx("nope"))
    expect(response.status).toBe(404)
    expect(await response.json()).toEqual({ message: "Employé introuvable." })
  })
})

describe("PATCH /employee/[id]", () => {
  test("modifie la fiche avec les champs envoyés, l'id vient de l'URL", async () => {
    employees.update.mockResolvedValue({
      ...employee,
      phone: "555-0000",
    } as never)

    const response = await PATCH(
      request(
        "employee/employee-id",
        json("PATCH", JSON.stringify({ phone: "555-0000" }))
      ),
      ctx("employee-id")
    )

    expect(employees.update).toHaveBeenCalledWith("employee-id", {
      phone: "555-0000",
    })
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      id: "employee-id",
      phone: "555-0000",
    })
  })

  test("une fiche introuvable répond 404", async () => {
    employees.update.mockRejectedValue(new NotFound("Employé introuvable."))
    const response = await PATCH(
      request(
        "employee/x",
        json("PATCH", JSON.stringify({ phone: "555-0000" }))
      ),
      ctx("x")
    )
    expect(response.status).toBe(404)
  })

  test("sans `employee:update` : 403 ; un rang supérieur aussi", async () => {
    employees.update.mockRejectedValue(new ForbiddenError("employee:update"))
    const response = await PATCH(
      request(
        "employee/e",
        json("PATCH", JSON.stringify({ phone: "555-0000" }))
      ),
      ctx("e")
    )
    expect(response.status).toBe(403)
  })

  test("une validation refusée répond 400 ; un corps qui n'est pas un objet aussi, sans appeler le service", async () => {
    employees.update.mockRejectedValue(
      new ValidationError(z.number().safeParse("x").error!)
    )
    expect(
      (await PATCH(request("employee/e", json("PATCH", "{}")), ctx("e"))).status
    ).toBe(400)

    employees.update.mockClear()
    const response = await PATCH(
      request("employee/e", json("PATCH", "pas du json")),
      ctx("e")
    )
    expect(response.status).toBe(400)
    expect(employees.update).not.toHaveBeenCalled()
  })
})

describe("POST /employee/[id]/role", () => {
  test("change le grade et renvoie l'employé", async () => {
    employees.changeRole.mockResolvedValue(employee as never)

    const response = await POST_ROLE(
      request(
        "employee/employee-id/role",
        json("POST", JSON.stringify({ roleId: "r6" }))
      ),
      ctx("employee-id")
    )

    expect(employees.changeRole).toHaveBeenCalledWith("employee-id", {
      roleId: "r6",
    })
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ id: "employee-id" })
  })

  test("sa propre fiche, une fiche sans compte ou le dernier Admin : 409", async () => {
    employees.changeRole.mockRejectedValue(
      new Conflict("Modifiez votre grade depuis un autre compte.")
    )
    const response = await POST_ROLE(
      request(
        "employee/e/role",
        json("POST", JSON.stringify({ roleId: "r6" }))
      ),
      ctx("e")
    )
    expect(response.status).toBe(409)
  })

  test("sans `account:assign-role` : 403", async () => {
    employees.changeRole.mockRejectedValue(
      new ForbiddenError("account:assign-role")
    )
    const response = await POST_ROLE(
      request(
        "employee/e/role",
        json("POST", JSON.stringify({ roleId: "r6" }))
      ),
      ctx("e")
    )
    expect(response.status).toBe(403)
  })

  test("un corps qui n'est pas un objet JSON répond 400, sans appeler le service", async () => {
    const response = await POST_ROLE(
      request("employee/e/role", json("POST", "[1]")),
      ctx("e")
    )
    expect(response.status).toBe(400)
    expect(employees.changeRole).not.toHaveBeenCalled()
  })
})

describe("DELETE /employee/[id]", () => {
  test("supprime l'employé : 204 sans corps, l'id vient de l'URL", async () => {
    employees.delete.mockResolvedValue(undefined)
    const response = await DELETE_ONE(
      request("employee/employee-id", { method: "DELETE" }),
      ctx("employee-id")
    )
    expect(employees.delete).toHaveBeenCalledWith("employee-id")
    expect(response.status).toBe(204)
    expect(await response.text()).toBe("")
  })

  test("une fiche introuvable répond 404", async () => {
    employees.delete.mockRejectedValue(new NotFound("Employé introuvable."))
    const response = await DELETE_ONE(
      request("employee/x", { method: "DELETE" }),
      ctx("x")
    )
    expect(response.status).toBe(404)
  })

  test("sa propre fiche ou le dernier Admin : 409 avec le message", async () => {
    employees.delete.mockRejectedValue(
      new Conflict(
        "C'est le dernier Admin : il ne peut être ni supprimé ni rétrogradé."
      )
    )
    const response = await DELETE_ONE(
      request("employee/e", { method: "DELETE" }),
      ctx("e")
    )
    expect(response.status).toBe(409)
    expect(await response.json()).toMatchObject({
      message: expect.stringContaining("dernier Admin"),
    })
  })

  test("sans `employee:delete` ou `account:delete` : 403 ; sans session : 401", async () => {
    employees.delete.mockRejectedValue(new ForbiddenError("account:delete"))
    expect(
      (await DELETE_ONE(request("employee/e", { method: "DELETE" }), ctx("e")))
        .status
    ).toBe(403)

    employees.delete.mockRejectedValue(new UnauthenticatedError())
    expect(
      (await DELETE_ONE(request("employee/e", { method: "DELETE" }), ctx("e")))
        .status
    ).toBe(401)
  })
})

describe("DELETE /employees", () => {
  test("supprime plusieurs employés : 200 avec { success, fail }", async () => {
    const result = {
      success: ["a"],
      fail: [{ id: "b", reason: "Employé introuvable." }],
    }
    employees.deleteMany.mockResolvedValue(result)

    const response = await DELETE(
      request("employees", json("DELETE", JSON.stringify({ ids: ["a", "b"] })))
    )

    expect(employees.deleteMany).toHaveBeenCalledWith({ ids: ["a", "b"] })
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(result)
  })

  test("tout refusé : toujours 200, le détail est dans `fail`", async () => {
    employees.deleteMany.mockResolvedValue({
      success: [],
      fail: [{ id: "a", reason: "Employé introuvable." }],
    })
    const response = await DELETE(
      request("employees", json("DELETE", JSON.stringify({ ids: ["a"] })))
    )
    expect(response.status).toBe(200)
  })

  test("une sélection invalide répond 400 ; un corps qui n'est pas un objet aussi, sans appeler le service", async () => {
    employees.deleteMany.mockRejectedValue(
      new ValidationError(z.number().safeParse("x").error!)
    )
    expect(
      (
        await DELETE(
          request("employees", json("DELETE", JSON.stringify({ ids: [] })))
        )
      ).status
    ).toBe(400)

    employees.deleteMany.mockClear()
    for (const invalid of ["pas du json", "[1]", ""]) {
      const response = await DELETE(
        request("employees", json("DELETE", invalid))
      )
      expect(response.status).toBe(400)
    }
    expect(employees.deleteMany).not.toHaveBeenCalled()
  })

  test("sans permission : 403 ; sans session : 401", async () => {
    employees.deleteMany.mockRejectedValue(
      new ForbiddenError("employee:delete")
    )
    expect(
      (
        await DELETE(
          request("employees", json("DELETE", JSON.stringify({ ids: ["a"] })))
        )
      ).status
    ).toBe(403)

    employees.deleteMany.mockRejectedValue(new UnauthenticatedError())
    expect(
      (
        await DELETE(
          request("employees", json("DELETE", JSON.stringify({ ids: ["a"] })))
        )
      ).status
    ).toBe(401)
  })
})

describe("POST /employee/[id]/suspend", () => {
  const dto = {
    reason: "Absences répétées",
    startedAt: "2026-10-20T00:00:00.000Z",
    endedAt: "2026-10-30T00:00:00.000Z",
  }

  test("suspend l'employé : le corps est relayé tel quel, l'id vient de l'URL", async () => {
    employees.suspend.mockResolvedValue(employee as never)

    const response = await POST_SUSPEND(
      request(
        "employee/employee-id/suspend",
        json("POST", JSON.stringify(dto))
      ),
      ctx("employee-id")
    )

    expect(employees.suspend).toHaveBeenCalledWith("employee-id", dto)
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ id: "employee-id" })
  })

  test("une durée indéterminée s'envoie avec `endedAt: null`", async () => {
    employees.suspend.mockResolvedValue(employee as never)
    const body = { reason: "Enquête en cours", endedAt: null }

    await POST_SUSPEND(
      request("employee/e/suspend", json("POST", JSON.stringify(body))),
      ctx("e")
    )

    expect(employees.suspend).toHaveBeenCalledWith("e", body)
  })

  test("sa propre fiche, une fiche sans compte ou un employé déjà suspendu : 409", async () => {
    employees.suspend.mockRejectedValue(
      new Conflict("Cet employé est déjà suspendu.")
    )
    const response = await POST_SUSPEND(
      request("employee/e/suspend", json("POST", JSON.stringify(dto))),
      ctx("e")
    )
    expect(response.status).toBe(409)
    expect(await response.json()).toMatchObject({
      message: "Cet employé est déjà suspendu.",
    })
  })

  test("une fiche introuvable répond 404", async () => {
    employees.suspend.mockRejectedValue(new NotFound("Employé introuvable."))
    const response = await POST_SUSPEND(
      request("employee/e/suspend", json("POST", JSON.stringify(dto))),
      ctx("e")
    )
    expect(response.status).toBe(404)
  })

  test("sans `account:suspend` : 403 ; sans session : 401", async () => {
    employees.suspend.mockRejectedValue(new ForbiddenError("account:suspend"))
    expect(
      (
        await POST_SUSPEND(
          request("employee/e/suspend", json("POST", JSON.stringify(dto))),
          ctx("e")
        )
      ).status
    ).toBe(403)

    employees.suspend.mockRejectedValue(new UnauthenticatedError())
    expect(
      (
        await POST_SUSPEND(
          request("employee/e/suspend", json("POST", JSON.stringify(dto))),
          ctx("e")
        )
      ).status
    ).toBe(401)
  })

  test("une validation refusée répond 400 ; un corps qui n'est pas un objet aussi, sans appeler le service", async () => {
    employees.suspend.mockRejectedValue(
      new ValidationError(z.number().safeParse("x").error!)
    )
    expect(
      (
        await POST_SUSPEND(
          request("employee/e/suspend", json("POST", JSON.stringify({}))),
          ctx("e")
        )
      ).status
    ).toBe(400)

    employees.suspend.mockClear()
    for (const invalid of ["pas du json", "[1]", ""]) {
      const response = await POST_SUSPEND(
        request("employee/e/suspend", json("POST", invalid)),
        ctx("e")
      )
      expect(response.status).toBe(400)
    }
    expect(employees.suspend).not.toHaveBeenCalled()
  })
})

describe("POST /employees/suspend", () => {
  const dto = {
    ids: ["a", "b"],
    reason: "Absences répétées",
    endedAt: null,
  }

  test("suspend plusieurs employés : 200 avec { success, fail }", async () => {
    const result = {
      success: ["a"],
      fail: [{ id: "b", reason: "Cet employé est déjà suspendu." }],
    }
    employees.suspendMany.mockResolvedValue(result)

    const response = await POST_SUSPEND_MANY(
      request("employees/suspend", json("POST", JSON.stringify(dto)))
    )

    expect(employees.suspendMany).toHaveBeenCalledWith(dto)
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(result)
  })

  test("tout refusé : toujours 200, le détail est dans `fail`", async () => {
    employees.suspendMany.mockResolvedValue({
      success: [],
      fail: [{ id: "a", reason: "Employé introuvable." }],
    })
    const response = await POST_SUSPEND_MANY(
      request("employees/suspend", json("POST", JSON.stringify(dto)))
    )
    expect(response.status).toBe(200)
  })

  test("une demande invalide répond 400 ; un corps qui n'est pas un objet aussi, sans appeler le service", async () => {
    employees.suspendMany.mockRejectedValue(
      new ValidationError(z.number().safeParse("x").error!)
    )
    expect(
      (
        await POST_SUSPEND_MANY(
          request(
            "employees/suspend",
            json("POST", JSON.stringify({ ids: [] }))
          )
        )
      ).status
    ).toBe(400)

    employees.suspendMany.mockClear()
    for (const invalid of ["pas du json", "[1]", ""]) {
      const response = await POST_SUSPEND_MANY(
        request("employees/suspend", json("POST", invalid))
      )
      expect(response.status).toBe(400)
    }
    expect(employees.suspendMany).not.toHaveBeenCalled()
  })

  test("sans permission : 403 ; sans session : 401", async () => {
    employees.suspendMany.mockRejectedValue(
      new ForbiddenError("account:suspend")
    )
    expect(
      (
        await POST_SUSPEND_MANY(
          request("employees/suspend", json("POST", JSON.stringify(dto)))
        )
      ).status
    ).toBe(403)

    employees.suspendMany.mockRejectedValue(new UnauthenticatedError())
    expect(
      (
        await POST_SUSPEND_MANY(
          request("employees/suspend", json("POST", JSON.stringify(dto)))
        )
      ).status
    ).toBe(401)
  })
})

describe("POST /employee/[id]/lift", () => {
  test("lève la suspension : l'id vient de l'URL, aucun corps, 200 avec l'employé", async () => {
    employees.lift.mockResolvedValue(employee as never)

    const response = await POST_LIFT(
      request("employee/employee-id/lift", { method: "POST" }),
      ctx("employee-id")
    )

    expect(employees.lift).toHaveBeenCalledWith("employee-id")
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ id: "employee-id" })
  })

  test("un employé pas suspendu ou sans compte : 409 avec le message", async () => {
    employees.lift.mockRejectedValue(
      new Conflict("Cet employé n'est pas suspendu.")
    )
    const response = await POST_LIFT(
      request("employee/e/lift", { method: "POST" }),
      ctx("e")
    )
    expect(response.status).toBe(409)
    expect(await response.json()).toMatchObject({
      message: "Cet employé n'est pas suspendu.",
    })
  })

  test("une fiche introuvable répond 404", async () => {
    employees.lift.mockRejectedValue(new NotFound("Employé introuvable."))
    const response = await POST_LIFT(
      request("employee/e/lift", { method: "POST" }),
      ctx("e")
    )
    expect(response.status).toBe(404)
  })

  test("sans `account:unsuspend` : 403 ; sans session : 401", async () => {
    employees.lift.mockRejectedValue(new ForbiddenError("account:unsuspend"))
    expect(
      (
        await POST_LIFT(
          request("employee/e/lift", { method: "POST" }),
          ctx("e")
        )
      ).status
    ).toBe(403)

    employees.lift.mockRejectedValue(new UnauthenticatedError())
    expect(
      (
        await POST_LIFT(
          request("employee/e/lift", { method: "POST" }),
          ctx("e")
        )
      ).status
    ).toBe(401)
  })
})

describe("POST /employees/lift", () => {
  test("lève plusieurs suspensions : 200 avec { success, fail }", async () => {
    const result = {
      success: ["a"],
      fail: [{ id: "b", reason: "Cet employé n'est pas suspendu." }],
    }
    employees.liftMany.mockResolvedValue(result)

    const response = await POST_LIFT_MANY(
      request(
        "employees/lift",
        json("POST", JSON.stringify({ ids: ["a", "b"] }))
      )
    )

    expect(employees.liftMany).toHaveBeenCalledWith({ ids: ["a", "b"] })
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(result)
  })

  test("tout refusé : toujours 200, le détail est dans `fail`", async () => {
    employees.liftMany.mockResolvedValue({
      success: [],
      fail: [{ id: "a", reason: "Employé introuvable." }],
    })
    const response = await POST_LIFT_MANY(
      request("employees/lift", json("POST", JSON.stringify({ ids: ["a"] })))
    )
    expect(response.status).toBe(200)
  })

  test("une sélection invalide répond 400 ; un corps qui n'est pas un objet aussi, sans appeler le service", async () => {
    employees.liftMany.mockRejectedValue(
      new ValidationError(z.number().safeParse("x").error!)
    )
    expect(
      (
        await POST_LIFT_MANY(
          request("employees/lift", json("POST", JSON.stringify({ ids: [] })))
        )
      ).status
    ).toBe(400)

    employees.liftMany.mockClear()
    for (const invalid of ["pas du json", "[1]", ""]) {
      const response = await POST_LIFT_MANY(
        request("employees/lift", json("POST", invalid))
      )
      expect(response.status).toBe(400)
    }
    expect(employees.liftMany).not.toHaveBeenCalled()
  })

  test("sans permission : 403 ; sans session : 401", async () => {
    employees.liftMany.mockRejectedValue(
      new ForbiddenError("account:unsuspend")
    )
    expect(
      (
        await POST_LIFT_MANY(
          request(
            "employees/lift",
            json("POST", JSON.stringify({ ids: ["a"] }))
          )
        )
      ).status
    ).toBe(403)

    employees.liftMany.mockRejectedValue(new UnauthenticatedError())
    expect(
      (
        await POST_LIFT_MANY(
          request(
            "employees/lift",
            json("POST", JSON.stringify({ ids: ["a"] }))
          )
        )
      ).status
    ).toBe(401)
  })
})

describe("POST /employee/[id]/password", () => {
  test("rend le mot de passe généré : 200 avec { temporaryPassword }", async () => {
    employees.changePassword.mockResolvedValue({
      temporaryPassword: "Kx7-pLm2-Qa9",
    })
    const response = await POST_PASSWORD(
      request("employee/employee-id/password", { method: "POST" }),
      ctx("employee-id")
    )
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ temporaryPassword: "Kx7-pLm2-Qa9" })
    expect(employees.changePassword).toHaveBeenCalledWith("employee-id")
  })

  test("son propre compte : 409 avec le message du service", async () => {
    employees.changePassword.mockRejectedValue(
      new Conflict("Votre propre compte se gère depuis « Mon profil ».")
    )
    const response = await POST_PASSWORD(
      request("employee/e/password", { method: "POST" }),
      ctx("e")
    )
    expect(response.status).toBe(409)
  })

  test("introuvable : 404 ; sans `account:reset-password` : 403 ; sans session : 401", async () => {
    for (const [error, status] of [
      [new NotFound("Employé introuvable."), 404],
      [new ForbiddenError("account:reset-password"), 403],
      [new UnauthenticatedError(), 401],
    ] as const) {
      employees.changePassword.mockRejectedValue(error)
      const response = await POST_PASSWORD(
        request("employee/e/password", { method: "POST" }),
        ctx("e")
      )
      expect(response.status).toBe(status)
    }
  })
})

describe("PATCH /employee/[id]/photo", () => {
  test("pose la photo : 200 avec l'employé, le corps part tel quel au service", async () => {
    employees.updatePhoto.mockResolvedValue({
      ...employee,
      photoId: "media-1",
    } as never)
    const response = await PATCH_PHOTO(
      request(
        "employee/employee-id/photo",
        json("PATCH", JSON.stringify({ photoId: "media-1" }))
      ),
      ctx("employee-id")
    )
    expect(response.status).toBe(200)
    expect((await response.json()).photoId).toBe("media-1")
    expect(employees.updatePhoto).toHaveBeenCalledWith("employee-id", {
      photoId: "media-1",
    })
  })

  test("`photoId: null` retire la photo", async () => {
    employees.updatePhoto.mockResolvedValue(employee as never)
    await PATCH_PHOTO(
      request(
        "employee/e/photo",
        json("PATCH", JSON.stringify({ photoId: null }))
      ),
      ctx("e")
    )
    expect(employees.updatePhoto).toHaveBeenCalledWith("e", { photoId: null })
  })

  test("la route ne vérifie rien : le service refuse sans `employee:update-photo` (403), pour un rang supérieur (403), une fiche ou un média inconnus (404), une demande invalide (400), l'absence de session (401)", async () => {
    for (const [error, status] of [
      [new ForbiddenError("employee:update-photo"), 403],
      [
        new Forbidden(
          "Vous ne gérez que les membres de rang inférieur au vôtre."
        ),
        403,
      ],
      [new NotFound("Employé introuvable."), 404],
      [new BadRequest("Le fichier doit être une image."), 400],
      [new UnauthenticatedError(), 401],
    ] as const) {
      employees.updatePhoto.mockRejectedValue(error)
      const response = await PATCH_PHOTO(
        request(
          "employee/e/photo",
          json("PATCH", JSON.stringify({ photoId: "media-1" }))
        ),
        ctx("e")
      )
      expect(response.status).toBe(status)
    }
  })

  test("un corps qui n'est pas du JSON : 400, le service n'est pas appelé", async () => {
    const response = await PATCH_PHOTO(
      request("employee/e/photo", json("PATCH", "pas du json")),
      ctx("e")
    )
    expect(response.status).toBe(400)
    expect(employees.updatePhoto).not.toHaveBeenCalled()
  })
})

describe("POST /employee/[id]/revoke-sessions", () => {
  test("ferme les sessions du compte : 204 sans corps", async () => {
    employees.revokeSessions.mockResolvedValue(undefined)
    const response = await POST_REVOKE_SESSIONS(
      request("employee/employee-id/revoke-sessions", { method: "POST" }),
      ctx("employee-id")
    )
    expect(response.status).toBe(204)
    expect(await response.text()).toBe("")
    expect(employees.revokeSessions).toHaveBeenCalledWith("employee-id")
  })

  test("son propre compte : 409 ; introuvable : 404 ; sans `account:revoke-sessions` : 403 ; sans session : 401", async () => {
    for (const [error, status] of [
      [new Conflict("Utilisez « Mon profil »."), 409],
      [new NotFound("Employé introuvable."), 404],
      [new ForbiddenError("account:revoke-sessions"), 403],
      [new UnauthenticatedError(), 401],
    ] as const) {
      employees.revokeSessions.mockRejectedValue(error)
      const response = await POST_REVOKE_SESSIONS(
        request("employee/e/revoke-sessions", { method: "POST" }),
        ctx("e")
      )
      expect(response.status).toBe(status)
    }
  })
})

describe("POST /employees/role", () => {
  test("attribue un grade à plusieurs employés : 200 avec { success, fail }", async () => {
    const result = {
      success: ["a"],
      fail: [{ id: "b", reason: "C'est le dernier Admin." }],
    }
    employees.changeRoleMany.mockResolvedValue(result)
    const response = await POST_ROLE_MANY(
      request(
        "employees/role",
        json("POST", JSON.stringify({ ids: ["a", "b"], roleId: "agent" }))
      )
    )
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(result)
    expect(employees.changeRoleMany).toHaveBeenCalledWith({
      ids: ["a", "b"],
      roleId: "agent",
    })
  })

  test("grade inconnu : 404 ; trop haut ou sans `account:assign-role` : 403 ; sans session : 401", async () => {
    for (const [error, status] of [
      [new NotFound("Grade introuvable."), 404],
      [new ForbiddenError("account:assign-role"), 403],
      [new UnauthenticatedError(), 401],
    ] as const) {
      employees.changeRoleMany.mockRejectedValue(error)
      const response = await POST_ROLE_MANY(
        request(
          "employees/role",
          json("POST", JSON.stringify({ ids: ["a"], roleId: "x" }))
        )
      )
      expect(response.status).toBe(status)
    }
  })
})

describe("POST /employees/zones", () => {
  test("affecte plusieurs employés aux mêmes zones : 200 avec { success, fail }", async () => {
    const result = {
      success: ["a"],
      fail: [{ id: "b", reason: "Vous ne pouvez pas gérer ce membre." }],
    }
    employees.setZonesMany.mockResolvedValue(result)
    const response = await POST_ZONES_MANY(
      request(
        "employees/zones",
        json(
          "POST",
          JSON.stringify({ ids: ["a", "b"], zoneIds: ["zone-nord"] })
        )
      )
    )
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(result)
    expect(employees.setZonesMany).toHaveBeenCalledWith({
      ids: ["a", "b"],
      zoneIds: ["zone-nord"],
    })
  })

  test("une liste vide est transmise telle quelle : elle retire l'affectation", async () => {
    employees.setZonesMany.mockResolvedValue({ success: ["a"], fail: [] })
    await POST_ZONES_MANY(
      request(
        "employees/zones",
        json("POST", JSON.stringify({ ids: ["a"], zoneIds: [] }))
      )
    )
    expect(employees.setZonesMany).toHaveBeenCalledWith({
      ids: ["a"],
      zoneIds: [],
    })
  })

  test("zone inconnue : 400 ; sans `employee:update` : 403 ; sans session : 401", async () => {
    for (const [error, status] of [
      [new BadRequest("Zone introuvable."), 400],
      [new ForbiddenError("employee:update"), 403],
      [new UnauthenticatedError(), 401],
    ] as const) {
      employees.setZonesMany.mockRejectedValue(error)
      const response = await POST_ZONES_MANY(
        request(
          "employees/zones",
          json("POST", JSON.stringify({ ids: ["a"], zoneIds: ["x"] }))
        )
      )
      expect(response.status).toBe(status)
    }
  })

  test("un corps qui n'est pas un objet JSON répond 400, sans appeler le service", async () => {
    const response = await POST_ZONES_MANY(
      request("employees/zones", json("POST", "pas du json"))
    )
    expect(response.status).toBe(400)
    expect(employees.setZonesMany).not.toHaveBeenCalled()
  })
})

describe("POST /employees/revoke-all-sessions", () => {
  test("« Tout déconnecter » : 200 avec le nombre de comptes déconnectés", async () => {
    employees.revokeAllSessions.mockResolvedValue({ count: 4 })
    const response = await POST_REVOKE_ALL(
      request("employees/revoke-all-sessions", { method: "POST" })
    )
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ count: 4 })
  })

  test("sans `account:revoke-sessions` : 403 ; sans session : 401", async () => {
    for (const [error, status] of [
      [new ForbiddenError("account:revoke-sessions"), 403],
      [new UnauthenticatedError(), 401],
    ] as const) {
      employees.revokeAllSessions.mockRejectedValue(error)
      const response = await POST_REVOKE_ALL(
        request("employees/revoke-all-sessions", { method: "POST" })
      )
      expect(response.status).toBe(status)
    }
  })
})

describe("POST /employees/revoke-sessions", () => {
  test("déconnecte plusieurs employés : 200 avec { success, fail }", async () => {
    const result = {
      success: ["a"],
      fail: [{ id: "b", reason: "Employé introuvable." }],
    }
    employees.revokeSessionsMany.mockResolvedValue(result)
    const response = await POST_REVOKE_MANY(
      request(
        "employees/revoke-sessions",
        json("POST", JSON.stringify({ ids: ["a", "b"] }))
      )
    )
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(result)
    expect(employees.revokeSessionsMany).toHaveBeenCalledWith({
      ids: ["a", "b"],
    })
  })

  test("sans `account:revoke-sessions` : 403 ; sans session : 401", async () => {
    for (const [error, status] of [
      [new ForbiddenError("account:revoke-sessions"), 403],
      [new UnauthenticatedError(), 401],
    ] as const) {
      employees.revokeSessionsMany.mockRejectedValue(error)
      const response = await POST_REVOKE_MANY(
        request(
          "employees/revoke-sessions",
          json("POST", JSON.stringify({ ids: ["a"] }))
        )
      )
      expect(response.status).toBe(status)
    }
  })
})
