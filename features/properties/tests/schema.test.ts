// @vitest-environment node
import { describe, expect, test } from "vitest"

import {
  createPropertySchema,
  hasRentalPrice,
  hasSellingPrice,
  PROPERTY_ADDRESS_MAX_LENGTH,
  PROPERTY_COMMERCIAL_MODES,
  PROPERTY_COORDINATE_MAX,
  PROPERTY_DESCRIPTION_MAX_LENGTH,
  PROPERTY_NAME_MAX_LENGTH,
  PROPERTY_PRICE_MAX,
  PROPERTY_STORAGE_CAPACITY_MAX,
  PROPERTY_SUMMARY_MAX_LENGTH,
  propertyIdSchema,
  updatePropertySchema,
  type CreatePropertyDto,
} from "../dto/schema"

const PHOTO = { id: "photo-1", name: "facade.jpg", url: "blob:facade" }

// Le strict nécessaire : « location et vente » avec ses deux prix, et une photo.
const VALID: CreatePropertyDto = {
  name: "Villa Vespucci Beach",
  typeId: "type-1",
  categoryId: "category-1",
  summary: "Villa pieds dans l'eau, vue sur la baie",
  address: "4 Vespucci Boulevard, Del Perro",
  commercialMode: "both",
  rentalPrice: 250,
  sellingPrice: 30000,
  photos: [PHOTO],
}

// Les erreurs d'un champ, ou `[]` si le champ est valide.
function errorsOf(value: unknown, field: string) {
  const result = createPropertySchema.safeParse(value)
  return result.success
    ? []
    : result.error.issues
        .filter((issue) => issue.path[0] === field)
        .map((issue) => issue.message)
}

const withFields = (fields: Record<string, unknown>) => ({
  ...VALID,
  ...fields,
})

describe("createPropertySchema", () => {
  test("accepte le strict nécessaire et pose les défauts", () => {
    expect(createPropertySchema.parse(VALID)).toEqual({
      ...VALID,
      description: "",
      isFurnished: false,
      storageType: "none",
      storageCapacity: null,
      x: null,
      y: null,
      mapView: null,
      isOnline: true,
      isAvailable: true,
    })
  })

  test("la catégorie est obligatoire, comme le type : absente ou vide, elle est refusée", () => {
    expect(
      errorsOf(withFields({ categoryId: undefined }), "categoryId")
    ).toHaveLength(1)
    expect(errorsOf(withFields({ categoryId: "" }), "categoryId")).toEqual([
      "Choisissez une catégorie.",
    ])
    expect(
      createPropertySchema.parse(withFields({ categoryId: " cat-1 " }))
        .categoryId
    ).toBe("cat-1")
  })

  test("rogne les espaces autour des textes", () => {
    const parsed = createPropertySchema.parse(
      withFields({
        name: "  Villa  ",
        summary: " Vue mer ",
        address: " 1 rue de la Paix ",
        description: " Belle vue ",
      })
    )

    expect(parsed).toMatchObject({
      name: "Villa",
      summary: "Vue mer",
      address: "1 rue de la Paix",
      description: "Belle vue",
    })
  })

  test.each([
    ["name", "   ", "Saisissez le nom du bien."],
    ["typeId", "", "Choisissez un type de propriété."],
    ["categoryId", "  ", "Choisissez une catégorie."],
    ["summary", "", "Saisissez l'accroche du bien."],
    ["address", "", "Saisissez l'adresse du bien."],
    ["photos", [], "Ajoutez au moins une photo."],
  ])("refuse %s vide", (field, value, message) => {
    expect(errorsOf(withFields({ [field]: value }), field)).toEqual([message])
  })

  test("refuse les textes trop longs", () => {
    for (const [field, max] of [
      ["name", PROPERTY_NAME_MAX_LENGTH],
      ["summary", PROPERTY_SUMMARY_MAX_LENGTH],
      ["address", PROPERTY_ADDRESS_MAX_LENGTH],
      ["description", PROPERTY_DESCRIPTION_MAX_LENGTH],
    ] as const) {
      expect(
        errorsOf(withFields({ [field]: "a".repeat(max + 1) }), field)
      ).toEqual([`Trop long (${max} caractères au plus).`])
      expect(errorsOf(withFields({ [field]: "a".repeat(max) }), field)).toEqual(
        []
      )
    }
  })

  test("l'accroche tient en 50 caractères (la V1 en admettait 250)", () => {
    expect(PROPERTY_SUMMARY_MAX_LENGTH).toBe(50)
  })

  describe("coffre de stockage", () => {
    test("« avec coffre » exige une capacité, portée par le champ capacité", () => {
      const errors = errorsOf(
        withFields({ storageType: "chest", storageCapacity: null }),
        "storageCapacity"
      )

      expect(errors).toEqual(["Indiquez la capacité du coffre."])
    })

    test("accepte « avec coffre » et sa capacité", () => {
      const parsed = createPropertySchema.parse(
        withFields({ storageType: "chest", storageCapacity: 250 })
      )

      expect(parsed).toMatchObject({
        storageType: "chest",
        storageCapacity: 250,
      })
    })

    test.each(["none", "onRequest"] as const)(
      "une capacité restée en mémoire est écartée avec « %s »",
      (storageType) => {
        const parsed = createPropertySchema.parse(
          withFields({ storageType, storageCapacity: 250 })
        )

        expect(parsed.storageCapacity).toBeNull()
      }
    )

    test("refuse une capacité nulle, décimale ou démesurée", () => {
      const chest = { storageType: "chest" }

      expect(
        errorsOf(
          withFields({ ...chest, storageCapacity: 0 }),
          "storageCapacity"
        )
      ).toEqual(["La capacité doit être supérieure à 0."])
      expect(
        errorsOf(
          withFields({ ...chest, storageCapacity: 1.5 }),
          "storageCapacity"
        )
      ).toEqual(["Indiquez la capacité du coffre."])
      expect(
        errorsOf(
          withFields({
            ...chest,
            storageCapacity: PROPERTY_STORAGE_CAPACITY_MAX + 1,
          }),
          "storageCapacity"
        )
      ).toEqual(["Capacité trop élevée."])
    })
  })

  describe("mode de commercialisation, prix et mise en ligne", () => {
    test("« location et vente » demande les deux prix, chacun sous son champ", () => {
      const value = withFields({
        commercialMode: "both",
        rentalPrice: null,
        sellingPrice: null,
      })

      expect(errorsOf(value, "rentalPrice")).toEqual([
        "Saisissez le prix de location.",
      ])
      expect(errorsOf(value, "sellingPrice")).toEqual([
        "Saisissez le prix de vente.",
      ])
    })

    test("« location » ne demande que le loyer : le prix de vente part à 0", () => {
      const parsed = createPropertySchema.parse(
        withFields({
          commercialMode: "rental",
          rentalPrice: 250,
          sellingPrice: 30000,
        })
      )

      expect(parsed).toMatchObject({ rentalPrice: 250, sellingPrice: 0 })
    })

    test("« vente » ne demande que le prix de vente : le loyer part à 0", () => {
      const parsed = createPropertySchema.parse(
        withFields({
          commercialMode: "sale",
          rentalPrice: 250,
          sellingPrice: 30000,
        })
      )

      expect(parsed).toMatchObject({ rentalPrice: 0, sellingPrice: 30000 })
    })

    test("un prix hors du mode n'est pas exigé : absent ou vide, il part à 0", () => {
      const sale = createPropertySchema.parse(
        withFields({ commercialMode: "sale", rentalPrice: null })
      )
      expect(sale).toMatchObject({ rentalPrice: 0, sellingPrice: 30000 })

      const rental = createPropertySchema.parse(
        withFields({
          commercialMode: "rental",
          rentalPrice: 90,
          sellingPrice: null,
        })
      )
      expect(rental).toMatchObject({ rentalPrice: 90, sellingPrice: 0 })

      // Le prix que le mode demande, lui, reste exigé.
      expect(
        errorsOf(
          withFields({ commercialMode: "sale", sellingPrice: null }),
          "sellingPrice"
        )
      ).toEqual(["Saisissez le prix de vente."])
      expect(
        errorsOf(
          withFields({ commercialMode: "rental", rentalPrice: null }),
          "rentalPrice"
        )
      ).toEqual(["Saisissez le prix de location."])
    })

    test("les deux prix enregistrés sont toujours des nombres, 0 pour « non concerné »", () => {
      for (const [commercialMode, rentalPrice, sellingPrice] of [
        ["rental", 250, 0],
        ["sale", 0, 30000],
        ["both", 250, 30000],
      ] as const) {
        const parsed = createPropertySchema.parse(
          withFields({ commercialMode })
        )

        expect(parsed.rentalPrice).toBe(rentalPrice)
        expect(parsed.sellingPrice).toBe(sellingPrice)
      }
    })

    test("un prix à 0 est refusé quand le mode le demande, accepté sinon", () => {
      expect(
        errorsOf(
          withFields({ commercialMode: "both", rentalPrice: 0 }),
          "rentalPrice"
        )
      ).toEqual(["Le prix doit être supérieur à 0."])
      expect(
        errorsOf(
          withFields({ commercialMode: "rental", sellingPrice: 0 }),
          "sellingPrice"
        )
      ).toEqual([])
      expect(
        errorsOf(
          withFields({ commercialMode: "sale", rentalPrice: 0 }),
          "rentalPrice"
        )
      ).toEqual([])
    })

    test.each([
      [0, "Le prix doit être supérieur à 0."],
      [-5, "Le prix doit être supérieur à 0."],
      [10.5, "Saisissez un prix valide."],
      ["abc", "Saisissez un prix valide."],
      [PROPERTY_PRICE_MAX + 1, "Prix trop élevé."],
    ])("refuse le prix %j", (price, message) => {
      expect(
        errorsOf(withFields({ rentalPrice: price }), "rentalPrice")
      ).toEqual([message])
      expect(
        errorsOf(withFields({ sellingPrice: price }), "sellingPrice")
      ).toEqual([message])
    })

    test("accepte le prix maximal", () => {
      expect(
        errorsOf(withFields({ rentalPrice: PROPERTY_PRICE_MAX }), "rentalPrice")
      ).toEqual([])
    })

    test("refuse un mode inconnu ou absent", () => {
      expect(
        errorsOf(withFields({ commercialMode: "gift" }), "commercialMode")
      ).toEqual(["Choisissez un mode de commercialisation."])
      expect(
        errorsOf(withFields({ commercialMode: undefined }), "commercialMode")
      ).toEqual(["Choisissez un mode de commercialisation."])
    })

    test("hasRentalPrice et hasSellingPrice disent quel prix le mode demande", () => {
      expect(
        PROPERTY_COMMERCIAL_MODES.map((mode) => [
          mode,
          hasRentalPrice(mode),
          hasSellingPrice(mode),
        ])
      ).toEqual([
        ["rental", true, false],
        ["sale", false, true],
        ["both", true, true],
      ])
    })

    test("la mise en ligne et la disponibilité sont deux booléens indépendants, vrais par défaut", () => {
      expect(createPropertySchema.parse(VALID)).toMatchObject({
        isOnline: true,
        isAvailable: true,
      })
      // Visible dans le catalogue mais ni achetable ni louable.
      expect(
        createPropertySchema.parse(withFields({ isAvailable: false }))
      ).toMatchObject({ isOnline: true, isAvailable: false })
      // Hors ligne.
      expect(
        createPropertySchema.parse(withFields({ isOnline: false }))
      ).toMatchObject({ isOnline: false, isAvailable: true })
    })

    test("refuse une mise en ligne ou une disponibilité qui ne sont pas des booléens", () => {
      expect(
        errorsOf(withFields({ isOnline: "oui" }), "isOnline")
      ).toHaveLength(1)
      expect(
        errorsOf(withFields({ isAvailable: 1 }), "isAvailable")
      ).toHaveLength(1)
    })
  })

  describe("vue de la carte (`mapView`)", () => {
    test("absente : pas de vue enregistrée", () => {
      expect(createPropertySchema.parse(VALID).mapView).toBeNull()
    })

    test("le centre se garde à deux décimales, avec le zoom", () => {
      expect(
        createPropertySchema.parse(
          withFields({ mapView: { x: -1000.8437, y: -954.8812, zoom: 5 } })
        ).mapView
      ).toEqual({ x: -1000.84, y: -954.88, zoom: 5 })
    })

    test("le zoom est un entier de 1 à 5", () => {
      for (const zoom of [0, 6, 2.5]) {
        expect(
          errorsOf(withFields({ mapView: { x: 0, y: 0, zoom } }), "mapView")
        ).toEqual(["Zoom invalide."])
      }
    })

    test("centre et zoom vont ensemble : une vue incomplète est refusée", () => {
      expect(
        errorsOf(withFields({ mapView: { x: 0, zoom: 3 } }), "mapView")
      ).not.toEqual([])
    })

    test("un centre hors de la carte est refusé", () => {
      expect(
        errorsOf(
          withFields({
            mapView: { x: PROPERTY_COORDINATE_MAX + 1, y: 0, zoom: 3 },
          }),
          "mapView"
        )
      ).toEqual(["Coordonnée hors de la carte."])
    })

    test("se modifie seule, et peut être retirée", () => {
      expect(
        updatePropertySchema.parse({ mapView: { x: 1, y: 2, zoom: 4 } })
      ).toEqual({ mapView: { x: 1, y: 2, zoom: 4 } })
      expect(updatePropertySchema.parse({ mapView: null })).toEqual({
        mapView: null,
      })
    })
  })

  describe("coordonnées", () => {
    test("accepte les deux, décimales et négatives comme sur la carte", () => {
      const parsed = createPropertySchema.parse(
        withFields({ x: -1265.42, y: -812.77 })
      )

      expect(parsed).toMatchObject({ x: -1265.42, y: -812.77 })
    })

    test("accepte aucune des deux : la position est facultative", () => {
      expect(
        createPropertySchema.parse(withFields({ x: null, y: null }))
      ).toMatchObject({ x: null, y: null })
    })

    test("l'une sans l'autre est refusée sous celle qui manque", () => {
      expect(errorsOf(withFields({ x: 10, y: null }), "y")).toEqual([
        "Renseignez les deux coordonnées.",
      ])
      expect(errorsOf(withFields({ x: null, y: 10 }), "x")).toEqual([
        "Renseignez les deux coordonnées.",
      ])
    })

    test("refuse une coordonnée hors de la carte", () => {
      expect(
        errorsOf(withFields({ x: PROPERTY_COORDINATE_MAX + 1, y: 0 }), "x")
      ).toEqual(["Coordonnée hors de la carte."])
    })

    test("garde deux décimales : un clic sur la carte en donne bien plus", () => {
      expect(
        createPropertySchema.parse(withFields({ x: -1265.41873, y: -812.7749 }))
      ).toMatchObject({ x: -1265.42, y: -812.77 })
      expect(
        updatePropertySchema.parse({ x: 100.005, y: 0.004 })
      ).toMatchObject({ x: 100.01, y: 0 })
    })

    test("refuse du texte : une coordonnée est un nombre", () => {
      expect(errorsOf(withFields({ x: "-1265.42", y: 0 }), "x")).toEqual([
        "Coordonnée invalide.",
      ])
    })
  })

  test("les erreurs inter-champs s'ajoutent à celles des champs vides : tout apparaît d'un coup", () => {
    const result = createPropertySchema.safeParse(
      withFields({
        name: "",
        storageType: "chest",
        storageCapacity: null,
        rentalPrice: null,
        sellingPrice: null,
      })
    )

    expect(result.success).toBe(false)
    expect(result.error?.issues.map((issue) => issue.path[0])).toEqual(
      expect.arrayContaining([
        "name",
        "storageCapacity",
        "rentalPrice",
        "sellingPrice",
      ])
    )
  })

  test("un bien meublé, avec coffre, en ligne mais indisponible, passe en entier", () => {
    const parsed = createPropertySchema.parse({
      ...VALID,
      isFurnished: true,
      storageType: "chest",
      storageCapacity: 250,
      description: "Villa contemporaine.",
      x: -1265.42,
      y: -812.77,
      rentalPrice: 250,
      sellingPrice: 30000,
      isOnline: true,
      isAvailable: false,
    })

    expect(parsed).toMatchObject({
      isFurnished: true,
      storageCapacity: 250,
      rentalPrice: 250,
      sellingPrice: 30000,
      isOnline: true,
      isAvailable: false,
    })
  })
})

describe("updatePropertySchema", () => {
  test("accepte un seul champ : modification partielle, sans défaut qui écraserait le reste", () => {
    expect(updatePropertySchema.parse({ isAvailable: false })).toEqual({
      isAvailable: false,
    })
  })

  test("valide les champs envoyés comme à la création", () => {
    expect(updatePropertySchema.safeParse({ typeId: "" }).success).toBe(false)
    expect(updatePropertySchema.safeParse({ photos: [] }).success).toBe(false)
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
