// @vitest-environment node
import { NextRequest } from "next/server"
import { beforeEach, describe, expect, test, vi } from "vitest"
import { z } from "zod"

import { DashboardServicesImpl } from "@/features/dashboard/services"
import {
  ERROR_REASON,
  UnauthenticatedError,
  ValidationError,
} from "@/lib/errors"

import { GET } from "../dashboard/kpis/route"
import { GET as GET_REVENUE_BY_ZONE } from "../dashboard/revenue-by-zone/route"

vi.mock("@/features/dashboard/services", () => ({
  DashboardServicesImpl: { kpis: vi.fn(), revenueByZone: vi.fn() },
}))

const dashboard = vi.mocked(DashboardServicesImpl)

const kpis = {
  summary: {
    revenue: {
      total: 1000,
      deltaRate: 0.1,
      deltaAmount: 100,
      since: "2026-11-02",
    },
    rentals: 2,
    sales: 1,
    clients: { total: 10, deltaRate: 0 },
  },
  revenueByTransactionType: {
    types: [
      {
        transactionTypeId: "type-1",
        name: "Location LS",
        commercialMode: "rental",
        amount: 400,
      },
    ],
  },
}

const request = (query = "") =>
  new NextRequest(`http://localhost/api/v1/dashboard/kpis${query}`)

beforeEach(() => {
  vi.resetAllMocks()
  vi.spyOn(console, "error").mockImplementation(() => {})
})

describe("GET /dashboard/kpis", () => {
  test("renvoie les indicateurs du service", async () => {
    dashboard.kpis.mockResolvedValue(kpis as never)

    const response = await GET(request())

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(kpis)
  })

  test("sans paramètre, le service reçoit une query vide : tout s'affiche", async () => {
    dashboard.kpis.mockResolvedValue(kpis as never)

    await GET(request())

    expect(dashboard.kpis).toHaveBeenCalledWith({})
  })

  test("passe `from` et `to` au service, en texte", async () => {
    dashboard.kpis.mockResolvedValue(kpis as never)

    await GET(request("?from=2026-11-01&to=2026-11-30"))

    expect(dashboard.kpis).toHaveBeenCalledWith({
      from: "2026-11-01",
      to: "2026-11-30",
    })
  })

  test("une période refusée par le service répond 400", async () => {
    dashboard.kpis.mockRejectedValue(
      new ValidationError(z.string().safeParse(1).error!)
    )

    expect((await GET(request("?from=demain"))).status).toBe(400)
  })

  test("sans session : 401 et sa reason", async () => {
    dashboard.kpis.mockRejectedValue(new UnauthenticatedError())

    const response = await GET(request())

    expect(response.status).toBe(401)
    expect(await response.json()).toMatchObject({
      reason: ERROR_REASON.unauthenticated,
    })
  })
})

const revenueByZone = {
  zones: [
    { zoneId: "zone-nord", name: "Nord", amount: 1200 },
    { zoneId: "zone-sud", name: "Sud", amount: 0 },
  ],
}

const zoneRequest = (query = "") =>
  new NextRequest(`http://localhost/api/v1/dashboard/revenue-by-zone${query}`)

describe("GET /dashboard/revenue-by-zone", () => {
  test("renvoie le chiffre d'affaires par secteur du service", async () => {
    dashboard.revenueByZone.mockResolvedValue(revenueByZone)

    const response = await GET_REVENUE_BY_ZONE(zoneRequest())

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(revenueByZone)
  })

  test("sans paramètre, le service reçoit une query vide : tous les secteurs, toute la période", async () => {
    dashboard.revenueByZone.mockResolvedValue(revenueByZone)

    await GET_REVENUE_BY_ZONE(zoneRequest())

    expect(dashboard.revenueByZone).toHaveBeenCalledWith({})
  })

  test("passe la période et les secteurs au service, en texte", async () => {
    dashboard.revenueByZone.mockResolvedValue(revenueByZone)

    await GET_REVENUE_BY_ZONE(
      zoneRequest("?from=2026-11-01&to=2026-11-30&zoneIds=zone-nord,zone-sud")
    )

    expect(dashboard.revenueByZone).toHaveBeenCalledWith({
      from: "2026-11-01",
      to: "2026-11-30",
      zoneIds: "zone-nord,zone-sud",
    })
  })

  test("une demande refusée par le service répond 400", async () => {
    dashboard.revenueByZone.mockRejectedValue(
      new ValidationError(z.string().safeParse(1).error!)
    )

    expect((await GET_REVENUE_BY_ZONE(zoneRequest("?zoneIds="))).status).toBe(
      400
    )
  })

  test("sans session : 401 et sa reason", async () => {
    dashboard.revenueByZone.mockRejectedValue(new UnauthenticatedError())

    const response = await GET_REVENUE_BY_ZONE(zoneRequest())

    expect(response.status).toBe(401)
    expect(await response.json()).toMatchObject({
      reason: ERROR_REASON.unauthenticated,
    })
  })
})
