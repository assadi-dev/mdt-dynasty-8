// @vitest-environment node
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { getHttpErrorReason } from "@/core/http/http-errors"
import { ERROR_REASON } from "@/lib/errors"

import {
  fetchFeaturedPropertyOptionsApi,
  fetchManagedFeaturedPropertiesApi,
  publishFeaturedPropertiesApi,
} from "../services/featured-properties.api"

const fetchMock = vi.fn()

beforeEach(() => vi.stubGlobal("fetch", fetchMock))
afterEach(() => {
  fetchMock.mockReset()
  vi.unstubAllGlobals()
})

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  })

const CARD = {
  id: "a",
  name: "Villa Aurore",
  tagline: "Accroche.",
  address: null,
  isFurnished: true,
  chestType: "chest",
  chestCapacity: 350,
  coverUrl: "/api/v1/media?key=a",
}

const MANAGED = [{ ...CARD, isOnline: true, isAvailable: false }]

const OPTIONS = {
  categories: [{ id: "villas", name: "Villas" }],
  types: [{ id: "maison", name: "Maison" }],
  properties: [
    { ...CARD, typeId: null, categoryId: "villas", isAvailable: true },
  ],
}

describe("fetchManagedFeaturedPropertiesApi", () => {
  test("lit la liste du back-office", async () => {
    fetchMock.mockResolvedValue(json(MANAGED))

    expect(await fetchManagedFeaturedPropertiesApi()).toEqual(MANAGED)
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/featured-properties/manage",
      { signal: undefined }
    )
  })

  test("lève l'erreur de l'API, avec sa raison", async () => {
    fetchMock.mockResolvedValue(
      json(
        { message: "Permission manquante.", reason: ERROR_REASON.forbidden },
        403
      )
    )

    const error = await fetchManagedFeaturedPropertiesApi().catch((e) => e)

    expect(error.code).toBe(403)
    expect(getHttpErrorReason(error)).toBe(ERROR_REASON.forbidden)
  })

  test("refuse une réponse qui n'a pas la forme attendue", async () => {
    fetchMock.mockResolvedValue(json([{ id: "a" }]))

    await expect(fetchManagedFeaturedPropertiesApi()).rejects.toThrow()
  })
})

describe("fetchFeaturedPropertyOptionsApi", () => {
  test("lit les filtres et les biens, avec leur type éventuellement nul", async () => {
    fetchMock.mockResolvedValue(json(OPTIONS))

    expect(await fetchFeaturedPropertyOptionsApi()).toEqual(OPTIONS)
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/featured-properties/options",
      { signal: undefined }
    )
  })
})

describe("publishFeaturedPropertiesApi", () => {
  test("envoie la liste en PATCH et rend la liste enregistrée", async () => {
    fetchMock.mockResolvedValue(json(MANAGED))

    expect(await publishFeaturedPropertiesApi({ propertyIds: ["a"] })).toEqual(
      MANAGED
    )
    expect(fetchMock).toHaveBeenCalledWith("/api/v1/featured-properties", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ propertyIds: ["a"] }),
    })
  })

  test("lève le message d'un refus", async () => {
    fetchMock.mockResolvedValue(
      json({ message: "Un bien sans photo ne peut pas être ajouté." }, 400)
    )

    await expect(
      publishFeaturedPropertiesApi({ propertyIds: ["a"] })
    ).rejects.toThrow("Un bien sans photo ne peut pas être ajouté.")
  })
})
