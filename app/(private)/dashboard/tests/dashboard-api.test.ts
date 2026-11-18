// @vitest-environment node
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { getHttpErrorReason } from "@/core/http/http-errors"

import {
  fetchDashboardKpisApi,
  fetchRevenueByZoneApi,
} from "../services/dashboard.api"

// Ces tests visent la voie réseau : le mock est coupé (le dernier test le réactive).
const mock = vi.hoisted(() => ({
  enabled: false,
  kpis: vi.fn(),
  revenueByZone: vi.fn(),
}))

vi.mock("../mocks/dashboard.mock", () => ({
  get USE_DASHBOARD_MOCK() {
    return mock.enabled
  },
  DashboardMock: { kpis: mock.kpis, revenueByZone: mock.revenueByZone },
}))

const fetchMock = vi.fn()

const rawKpis = {
  summary: {
    revenue: {
      total: 1000,
      deltaRate: 0.1,
      deltaAmount: 100,
      since: "2026-11-02",
    },
    rentals: 2,
    sales: 1,
    clients: { total: 10, deltaRate: 0.05 },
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
  activityByWeekday: [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
    weekday,
    rentals: weekday,
    sales: 0,
    rentalsAmount: weekday * 100,
    salesAmount: 0,
  })),
  topContributors: [
    {
      employeeId: "employee-1",
      firstName: "Romy",
      lastName: "Lyons",
      rentals: 15,
      sales: 0,
      amount: 12_425,
    },
  ],
  // Sur le réseau, la date est un texte ISO.
  latestTransactions: [
    {
      transactionId: "transaction-1",
      propertyName: "Motel",
      propertyTypeName: "Appartement",
      transactionTypeName: "Location LS",
      commercialMode: "rental",
      total: 20,
      startedAt: "2026-09-19T01:42:00.000Z",
    },
  ],
}

const respond = (body: unknown, status = 200) => Response.json(body, { status })

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock)
})

afterEach(() => {
  mock.enabled = false
  fetchMock.mockReset()
  mock.kpis.mockReset()
  mock.revenueByZone.mockReset()
  vi.unstubAllGlobals()
})

describe("fetchDashboardKpisApi", () => {
  test("sans période : appelle la route sans paramètre", async () => {
    fetchMock.mockResolvedValue(respond(rawKpis))

    await fetchDashboardKpisApi()

    expect(fetchMock.mock.calls[0][0]).toBe("/api/v1/dashboard/kpis")
  })

  test("écrit la période en omettant les bornes vides", async () => {
    fetchMock.mockResolvedValue(respond(rawKpis))

    await fetchDashboardKpisApi({ from: "2026-11-01", to: "" })

    expect(fetchMock.mock.calls[0][0]).toBe(
      "/api/v1/dashboard/kpis?from=2026-11-01"
    )
  })

  test("transmet le signal d'annulation", async () => {
    fetchMock.mockResolvedValue(respond(rawKpis))
    const { signal } = new AbortController()

    await fetchDashboardKpisApi({}, signal)

    expect(fetchMock.mock.calls[0][1]).toMatchObject({ signal })
  })

  test("renvoie la réponse validée", async () => {
    fetchMock.mockResolvedValue(respond(rawKpis))

    await expect(fetchDashboardKpisApi()).resolves.toEqual({
      ...rawKpis,
      latestTransactions: [
        {
          ...rawKpis.latestTransactions[0],
          startedAt: new Date("2026-09-19T01:42:00.000Z"),
        },
      ],
    })
  })

  test("une réponse sans sept jours de la semaine est refusée", async () => {
    fetchMock.mockResolvedValue(
      respond({
        ...rawKpis,
        activityByWeekday: rawKpis.activityByWeekday.slice(0, 6),
      })
    )

    await expect(fetchDashboardKpisApi()).rejects.toThrow()
  })

  test("une réponse qui n'a pas la forme attendue lève", async () => {
    fetchMock.mockResolvedValue(respond({ summary: {} }))

    await expect(fetchDashboardKpisApi()).rejects.toThrow()
  })

  test("un refus de l'API lève avec sa reason", async () => {
    fetchMock.mockResolvedValue(
      respond(
        { message: "Authentification requise.", reason: "UNAUTHENTICATED" },
        401
      )
    )

    const error = await fetchDashboardKpisApi().catch((e: unknown) => e)

    expect(getHttpErrorReason(error)).toBe("UNAUTHENTICATED")
  })

  test("avec le mock activé, rien ne part sur le réseau", async () => {
    mock.enabled = true
    mock.kpis.mockResolvedValue(rawKpis)

    await fetchDashboardKpisApi({ from: "2026-11-01" })

    expect(mock.kpis).toHaveBeenCalledWith({ from: "2026-11-01" })
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

const rawRevenueByZone = {
  zones: [
    { zoneId: "zone-nord", name: "Nord", amount: 1200 },
    { zoneId: "zone-sud", name: "Sud", amount: 0 },
  ],
}

describe("fetchRevenueByZoneApi", () => {
  test("sans paramètre : appelle la route sans paramètre", async () => {
    fetchMock.mockResolvedValue(respond(rawRevenueByZone))

    await fetchRevenueByZoneApi()

    expect(fetchMock.mock.calls[0][0]).toBe("/api/v1/dashboard/revenue-by-zone")
  })

  test("écrit la période et les secteurs, les secteurs séparés par des virgules, les bornes vides omises", async () => {
    fetchMock.mockResolvedValue(respond(rawRevenueByZone))

    await fetchRevenueByZoneApi({
      from: "2026-11-01",
      to: "",
      zoneIds: ["zone-nord", "zone-sud"],
    })

    expect(fetchMock.mock.calls[0][0]).toBe(
      "/api/v1/dashboard/revenue-by-zone?from=2026-11-01&zoneIds=zone-nord%2Czone-sud"
    )
  })

  test("transmet le signal d'annulation", async () => {
    fetchMock.mockResolvedValue(respond(rawRevenueByZone))
    const { signal } = new AbortController()

    await fetchRevenueByZoneApi({}, signal)

    expect(fetchMock.mock.calls[0][1]).toMatchObject({ signal })
  })

  test("renvoie la réponse validée", async () => {
    fetchMock.mockResolvedValue(respond(rawRevenueByZone))

    await expect(fetchRevenueByZoneApi()).resolves.toEqual(rawRevenueByZone)
  })

  test("une réponse qui n'a pas la forme attendue lève", async () => {
    fetchMock.mockResolvedValue(
      respond({ zones: [{ zoneId: "zone-nord", name: "Nord" }] })
    )

    await expect(fetchRevenueByZoneApi()).rejects.toThrow()
  })

  test("un refus de l'API lève avec sa reason", async () => {
    fetchMock.mockResolvedValue(
      respond(
        { message: "Authentification requise.", reason: "UNAUTHENTICATED" },
        401
      )
    )

    const error = await fetchRevenueByZoneApi().catch((e: unknown) => e)

    expect(getHttpErrorReason(error)).toBe("UNAUTHENTICATED")
  })

  test("avec le mock activé, rien ne part sur le réseau", async () => {
    mock.enabled = true
    mock.revenueByZone.mockResolvedValue(rawRevenueByZone)

    await fetchRevenueByZoneApi({ from: "2026-11-01" })

    expect(mock.revenueByZone).toHaveBeenCalledWith({ from: "2026-11-01" })
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
