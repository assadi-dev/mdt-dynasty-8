import { describe, expect, test } from "vitest"

import type { Property } from "@/features/properties/dto/schema"

import {
  replaceCachedProperty,
  toDeleteTitle,
} from "../services/properties.utils"

const property = (id: string, isOnline: boolean) =>
  ({ id, name: id, isOnline }) as Property

describe("replaceCachedProperty", () => {
  test("une page de la liste : le bien de même id est remplacé, les autres restent", () => {
    const page = {
      items: [property("a", false), property("b", false)],
      total: 2,
    }

    expect(replaceCachedProperty(page, property("b", true))).toEqual({
      items: [property("a", false), property("b", true)],
      total: 2,
    })
  })

  test("la vue cartes (défilement infini) : chaque page est parcourue", () => {
    const data = {
      pages: [
        { items: [property("a", false)] },
        { items: [property("b", false)] },
      ],
      pageParams: [1, 2],
    }

    expect(replaceCachedProperty(data, property("b", true))).toEqual({
      pages: [
        { items: [property("a", false)] },
        { items: [property("b", true)] },
      ],
      pageParams: [1, 2],
    })
  })

  test("un bien absent de la page, ou une donnée inattendue : rien ne change", () => {
    const page = { items: [property("a", false)] }
    expect(replaceCachedProperty(page, property("z", true))).toEqual(page)
    expect(
      replaceCachedProperty(undefined, property("a", true))
    ).toBeUndefined()
    expect(replaceCachedProperty("texte", property("a", true))).toBe("texte")
  })
})

describe("toDeleteTitle", () => {
  test("un bien au singulier, plusieurs avec leur nombre", () => {
    expect(toDeleteTitle(1)).toBe("Supprimer ce bien ?")
    expect(toDeleteTitle(3)).toBe("Supprimer 3 biens ?")
  })
})
