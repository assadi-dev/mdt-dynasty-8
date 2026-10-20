import { beforeEach, describe, expect, test, vi } from "vitest"

import type { CreatePropertyDto } from "@/features/properties/dto/schema"

import { PropertiesMock } from "../mocks/properties.mock"

// Les listes « Type » et « Catégorie » sont les vraies (la base) : le mock des biens, lui, ne connaît que ses
// ids fictifs. Il ne peut pas juger ceux de la base, il les laisse passer.
vi.mock("../mocks/property-options.mock", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../mocks/property-options.mock")>()),
  USE_PROPERTY_OPTIONS_MOCK: false,
}))

// Les ids que la base a donnés, inconnus du mock.
const REAL_TYPE_ID = "5a1b8f0e-1c0d-4a3e-9b57-0d3a7f2c4e11"
const REAL_CATEGORY_ID = "9c4e7d21-6b8a-4f10-8e35-2a1f0b9d7c63"

const DTO: CreatePropertyDto = {
  name: "Studio Del Perro",
  typeId: REAL_TYPE_ID,
  categoryId: REAL_CATEGORY_ID,
  tagline: "Studio avec vue sur la plage",
  address: "4 Vespucci Boulevard, Del Perro",
  commercialMode: "both",
  rentalPrice: 1200,
  salePrice: 350000,
  photos: [{ id: "media-1", name: "salon.jpg" }],
}

beforeEach(() => PropertiesMock.reset())

describe("PropertiesMock avec les vraies listes de types et de catégories", () => {
  test("la création garde le type et la catégorie de la base, sans les refuser comme inconnus", async () => {
    const created = await PropertiesMock.create(DTO)

    expect(created.typeId).toBe(REAL_TYPE_ID)
    expect(created.categoryId).toBe(REAL_CATEGORY_ID)
    expect((await PropertiesMock.get(created.id)).typeId).toBe(REAL_TYPE_ID)
  })

  test("la modification accepte aussi un type de la base", async () => {
    const created = await PropertiesMock.create(DTO)
    const updated = await PropertiesMock.update(created.id, {
      typeId: "d2f6a9b4-3c1e-4b7a-8d05-6e9c1a2b3f47",
    })
    expect(updated.typeId).toBe("d2f6a9b4-3c1e-4b7a-8d05-6e9c1a2b3f47")
  })
})
