// @vitest-environment node
import { describe, expect, test } from "vitest"

import {
  createPropertySchema,
  PROPERTY_DESCRIPTION_MAX_LENGTH,
  PROPERTY_NAME_MAX_LENGTH,
  PROPERTY_PRICE_MAX,
  propertyIdSchema,
  updatePropertySchema,
} from "../dto/schema"

const VALID = {
  name: "Loft Vinewood Hills",
  typeId: "type-1",
  address: "3677 Whispymound Drive",
  price: 450000,
}

// Le premier message d'erreur d'un champ, ou `undefined` si le champ est valide.
function errorOf(field: string, value: unknown) {
  const result = createPropertySchema.safeParse({ ...VALID, [field]: value })
  return result.success
    ? undefined
    : result.error.issues.find((issue) => issue.path[0] === field)?.message
}

describe("createPropertySchema", () => {
  test("accepte les champs obligatoires seuls et pose les défauts", () => {
    expect(createPropertySchema.parse(VALID)).toEqual({
      ...VALID,
      categoryId: "",
      description: "",
      isPublished: false,
    })
  })

  test("rogne les espaces autour des textes", () => {
    const parsed = createPropertySchema.parse({
      ...VALID,
      name: "  Villa  ",
      address: "  1 rue de la Paix ",
      description: " Belle vue ",
    })

    expect(parsed).toMatchObject({
      name: "Villa",
      address: "1 rue de la Paix",
      description: "Belle vue",
    })
  })

  test.each([
    ["name", "   ", "Saisissez le nom du bien."],
    ["address", "", "Saisissez l'adresse du bien."],
    ["typeId", "", "Choisissez un type de bien."],
  ])("refuse un %s vide", (field, value, message) => {
    expect(errorOf(field, value)).toBe(message)
  })

  test("refuse un nom ou une description trop longs", () => {
    expect(errorOf("name", "a".repeat(PROPERTY_NAME_MAX_LENGTH + 1))).toMatch(
      /^Trop long/
    )
    expect(
      errorOf("description", "a".repeat(PROPERTY_DESCRIPTION_MAX_LENGTH + 1))
    ).toMatch(/^Trop long/)
  })

  describe("prix", () => {
    test("accepte un nombre comme son écriture en texte (champ du formulaire)", () => {
      expect(
        createPropertySchema.parse({ ...VALID, price: "250000" }).price
      ).toBe(250000)
      expect(createPropertySchema.parse({ ...VALID, price: 0 }).price).toBe(0)
    })

    test.each([
      ["vide", ""],
      ["espaces", "   "],
      ["texte", "abc"],
      ["décimal", 10.5],
      ["décimal en texte", "10.5"],
      ["absent", undefined],
    ])("refuse un prix %s", (_label, value) => {
      expect(errorOf("price", value)).toBe("Saisissez un prix valide.")
    })

    // Le resolver de React Hook Form affiche l'erreur imbriquée d'une union : toutes doivent être
    // en français, sinon le champ montre « Invalid input: expected number… ».
    test.each(["", "abc", "10.5", undefined])(
      "aucun message anglais ne fuit pour le prix %j",
      (value) => {
        const result = createPropertySchema.safeParse({
          ...VALID,
          price: value,
        })
        const messages: string[] = []
        const collect = (issues: { message: string; errors?: unknown }[]) => {
          for (const issue of issues) {
            messages.push(issue.message)
            if (Array.isArray(issue.errors)) {
              issue.errors.forEach((group) => collect(group))
            }
          }
        }
        collect(result.error?.issues ?? [])

        expect(messages.length).toBeGreaterThan(0)
        expect(new Set(messages)).toEqual(
          new Set(["Saisissez un prix valide."])
        )
      }
    )

    test("refuse un prix négatif ou au-delà du maximum", () => {
      expect(errorOf("price", -1)).toBe("Le prix ne peut pas être négatif.")
      expect(errorOf("price", PROPERTY_PRICE_MAX + 1)).toBe("Prix trop élevé.")
      expect(errorOf("price", PROPERTY_PRICE_MAX)).toBeUndefined()
    })
  })
})

describe("updatePropertySchema", () => {
  test("accepte un seul champ : modification partielle, sans défaut qui écraserait le reste", () => {
    expect(updatePropertySchema.parse({ isPublished: true })).toEqual({
      isPublished: true,
    })
  })

  test("valide les champs envoyés comme à la création", () => {
    expect(updatePropertySchema.parse({ price: "300" })).toEqual({ price: 300 })
    expect(updatePropertySchema.safeParse({ typeId: "" }).success).toBe(false)
  })

  test("exige au moins un champ", () => {
    const result = updatePropertySchema.safeParse({})

    expect(result.success).toBe(false)
    expect(result.error?.issues[0].message).toBe(
      "Aucune modification à enregistrer."
    )
  })
})

describe("propertyIdSchema", () => {
  test("refuse un identifiant vide", () => {
    expect(propertyIdSchema.safeParse("  ").success).toBe(false)
    expect(propertyIdSchema.parse(" abc ")).toBe("abc")
  })
})
