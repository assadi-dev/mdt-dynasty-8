// @vitest-environment node
import { describe, expect, test } from "vitest"

import {
  createPropertySchema,
  hasRentalPrice,
  hasSalePrice,
  PROPERTY_ADDRESS_MAX_LENGTH,
  PROPERTY_COMMERCIAL_MODES,
  PROPERTY_COORDINATE_MAX,
  PROPERTY_MAP_DEFAULT_ZOOM,
  PROPERTY_NAME_MAX_LENGTH,
  PROPERTY_PRICE_MAX,
  PROPERTY_CHEST_CAPACITY_MAX,
  PROPERTY_TAGLINE_MAX_LENGTH,
  PropertySchema,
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
  tagline: "Villa pieds dans l'eau, vue sur la baie",
  address: "4 Vespucci Boulevard, Del Perro",
  commercialMode: "both",
  rentalPrice: 250,
  salePrice: 30000,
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

// Les messages d'un chemin précis (« mapView.y »), ou `[]` si rien n'y est refusé.
function messagesAt(value: unknown, path: string) {
  const result = createPropertySchema.safeParse(value)
  return result.success
    ? []
    : result.error.issues
        .filter((issue) => issue.path.join(".") === path)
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
      chestType: "none",
      chestCapacity: 0,
      mapView: null,
      isOnline: true,
      isAvailable: true,
    })
  })

  // Tel que l'API le rend : les champs validés, un id, des photos avec leur rang, des dates en texte.
  const fromApi = () => ({
    ...createPropertySchema.parse(VALID),
    id: "property-1",
    photos: [{ id: "photo-1", name: "facade.jpg", position: 1 }],
    createdAt: "2026-10-20T10:00:00.000Z",
    updatedAt: "2026-10-20T10:00:00.000Z",
  })

  describe("catégorie : obligatoire", () => {
    test("absente, vide, blanche ou nulle : refusée, sous le champ", () => {
      for (const categoryId of ["", "   ", null]) {
        expect(errorsOf(withFields({ categoryId }), "categoryId")).toEqual(
          categoryId === null
            ? [expect.any(String)]
            : ["Choisissez une catégorie de bien."]
        )
      }
      const { categoryId: _category, ...withoutCategory } = VALID
      expect(errorsOf(withoutCategory, "categoryId")).toHaveLength(1)
    })

    test("renseignée, elle garde son id sans espaces autour", () => {
      expect(
        createPropertySchema.parse(withFields({ categoryId: " cat-1 " }))
          .categoryId
      ).toBe("cat-1")
    })

    test("rejouer la sortie en entrée donne la même sortie", () => {
      const once = createPropertySchema.parse(VALID)
      expect(createPropertySchema.parse(once).categoryId).toBe("category-1")
    })

    test("en modification partielle, une catégorie absente reste absente : elle n'est pas effacée", () => {
      const parsed = updatePropertySchema.parse({ name: "Autre nom" })
      expect(parsed).not.toHaveProperty("categoryId")
    })

    test('en modification, `null` ou `""` est refusé (on ne retire jamais la catégorie), un id la change', () => {
      expect(updatePropertySchema.safeParse({ categoryId: null }).success).toBe(
        false
      )
      expect(updatePropertySchema.safeParse({ categoryId: "" }).success).toBe(
        false
      )
      expect(
        updatePropertySchema.parse({ categoryId: " cat-2 " }).categoryId
      ).toBe("cat-2")
    })

    test("`categoryId` seul est une modification (pas « aucune modification à enregistrer »)", () => {
      expect(
        updatePropertySchema.safeParse({ categoryId: "cat-2" }).success
      ).toBe(true)
    })

    test("le bien rendu par l'API a toujours une catégorie", () => {
      expect(PropertySchema.safeParse(fromApi()).success).toBe(true)
      expect(
        PropertySchema.safeParse({ ...fromApi(), categoryId: null }).success
      ).toBe(false)
    })
  })

  describe.each([
    ["typeId", "type-1", " type-2 ", "type-2"],
    [
      "address",
      "4 Vespucci Boulevard, Del Perro",
      " 1 rue de la Paix ",
      "1 rue de la Paix",
    ],
  ] as const)("%s : facultatif", (field, valid, padded, trimmed) => {
    test("absent, vide, blanc ou nul : le bien n'en a pas (`null`), sans erreur", () => {
      for (const value of [undefined, "", "   ", null]) {
        const result = createPropertySchema.safeParse(
          withFields({ [field]: value })
        )
        expect(result.success).toBe(true)
        expect(result.data?.[field]).toBeNull()
      }
    })

    test("renseigné, il garde sa valeur sans espaces autour", () => {
      expect(
        createPropertySchema.parse(withFields({ [field]: padded }))[field]
      ).toBe(trimmed)
      expect(
        createPropertySchema.parse(withFields({ [field]: valid }))[field]
      ).toBe(valid)
    })

    test("rejouer la sortie en entrée donne la même sortie", () => {
      const once = createPropertySchema.parse(withFields({ [field]: "" }))
      expect(createPropertySchema.parse(once)[field]).toBeNull()
    })

    test("en modification partielle, un champ absent reste absent : il n'est pas effacé", () => {
      expect(
        updatePropertySchema.parse({ name: "Autre nom" })
      ).not.toHaveProperty(field)
    })

    test('en modification, `null` ou `""` le retire, une valeur le change', () => {
      expect(updatePropertySchema.parse({ [field]: null })[field]).toBeNull()
      expect(updatePropertySchema.parse({ [field]: "" })[field]).toBeNull()
      expect(updatePropertySchema.parse({ [field]: padded })[field]).toBe(
        trimmed
      )
    })

    test("seul, il est une modification (pas « aucune modification à enregistrer »)", () => {
      expect(updatePropertySchema.safeParse({ [field]: null }).success).toBe(
        true
      )
    })

    test("le bien rendu par l'API peut ne pas en avoir", () => {
      const result = PropertySchema.safeParse({ ...fromApi(), [field]: null })
      expect(result.success).toBe(true)
      expect(result.data?.[field]).toBeNull()
    })
  })

  test("rogne les espaces autour des textes", () => {
    const parsed = createPropertySchema.parse(
      withFields({
        name: "  Villa  ",
        tagline: " Vue mer ",
        address: " 1 rue de la Paix ",
        description: " Belle vue ",
      })
    )

    expect(parsed).toMatchObject({
      name: "Villa",
      tagline: "Vue mer",
      address: "1 rue de la Paix",
      description: "Belle vue",
    })
  })

  test.each([
    ["name", "   ", "Saisissez le nom du bien."],
    ["tagline", "", "Saisissez l'accroche du bien."],
    ["photos", [], "Ajoutez au moins une photo."],
  ])("refuse %s vide", (field, value, message) => {
    expect(errorsOf(withFields({ [field]: value }), field)).toEqual([message])
  })

  test("refuse les textes trop longs", () => {
    for (const [field, max] of [
      ["name", PROPERTY_NAME_MAX_LENGTH],
      ["tagline", PROPERTY_TAGLINE_MAX_LENGTH],
      ["address", PROPERTY_ADDRESS_MAX_LENGTH],
    ] as const) {
      expect(
        errorsOf(withFields({ [field]: "a".repeat(max + 1) }), field)
      ).toEqual([`Trop long (${max} caractères au plus).`])
      expect(errorsOf(withFields({ [field]: "a".repeat(max) }), field)).toEqual(
        []
      )
    }
  })

  test("la description n'a pas de limite de longueur", () => {
    expect(
      errorsOf(withFields({ description: "a".repeat(100_000) }), "description")
    ).toEqual([])
  })

  test("l'accroche tient en 50 caractères (la V1 en admettait 250)", () => {
    expect(PROPERTY_TAGLINE_MAX_LENGTH).toBe(50)
  })

  describe("coffre de stockage", () => {
    test("« avec coffre » exige une capacité, portée par le champ capacité", () => {
      const errors = errorsOf(
        withFields({ chestType: "chest", chestCapacity: null }),
        "chestCapacity"
      )

      expect(errors).toEqual(["Indiquez la capacité du coffre."])
    })

    test("accepte « avec coffre » et sa capacité", () => {
      const parsed = createPropertySchema.parse(
        withFields({ chestType: "chest", chestCapacity: 250 })
      )

      expect(parsed).toMatchObject({
        chestType: "chest",
        chestCapacity: 250,
      })
    })

    test.each(["none", "onRequest"] as const)(
      "une capacité restée en mémoire est remise à 0 avec « %s »",
      (chestType) => {
        const parsed = createPropertySchema.parse(
          withFields({ chestType, chestCapacity: 250 })
        )

        expect(parsed.chestCapacity).toBe(0)
      }
    )

    test("sans coffre, une capacité vide ou à 0 est acceptée et enregistrée à 0", () => {
      for (const chestCapacity of [null, 0]) {
        expect(
          createPropertySchema.parse(withFields({ chestCapacity }))
            .chestCapacity
        ).toBe(0)
      }
    })

    test("refuse une capacité nulle, décimale ou démesurée", () => {
      const chest = { chestType: "chest" }

      expect(
        errorsOf(withFields({ ...chest, chestCapacity: 0 }), "chestCapacity")
      ).toEqual(["La capacité doit être supérieure à 0."])
      expect(
        errorsOf(withFields({ ...chest, chestCapacity: 1.5 }), "chestCapacity")
      ).toEqual(["Indiquez la capacité du coffre."])
      expect(
        errorsOf(
          withFields({
            ...chest,
            chestCapacity: PROPERTY_CHEST_CAPACITY_MAX + 1,
          }),
          "chestCapacity"
        )
      ).toEqual(["Capacité trop élevée."])
    })
  })

  describe("mode de commercialisation, prix et mise en ligne", () => {
    test("« location et vente » demande les deux prix, chacun sous son champ", () => {
      const value = withFields({
        commercialMode: "both",
        rentalPrice: null,
        salePrice: null,
      })

      expect(errorsOf(value, "rentalPrice")).toEqual([
        "Saisissez le prix de location.",
      ])
      expect(errorsOf(value, "salePrice")).toEqual([
        "Saisissez le prix de vente.",
      ])
    })

    test("« location » ne demande que le loyer : le prix de vente part à 0", () => {
      const parsed = createPropertySchema.parse(
        withFields({
          commercialMode: "rental",
          rentalPrice: 250,
          salePrice: 30000,
        })
      )

      expect(parsed).toMatchObject({ rentalPrice: 250, salePrice: 0 })
    })

    test("« vente » ne demande que le prix de vente : le loyer part à 0", () => {
      const parsed = createPropertySchema.parse(
        withFields({
          commercialMode: "sale",
          rentalPrice: 250,
          salePrice: 30000,
        })
      )

      expect(parsed).toMatchObject({ rentalPrice: 0, salePrice: 30000 })
    })

    test("un prix hors du mode n'est pas exigé : absent ou vide, il part à 0", () => {
      const sale = createPropertySchema.parse(
        withFields({ commercialMode: "sale", rentalPrice: null })
      )
      expect(sale).toMatchObject({ rentalPrice: 0, salePrice: 30000 })

      const rental = createPropertySchema.parse(
        withFields({
          commercialMode: "rental",
          rentalPrice: 90,
          salePrice: null,
        })
      )
      expect(rental).toMatchObject({ rentalPrice: 90, salePrice: 0 })

      // Le prix que le mode demande, lui, reste exigé.
      expect(
        errorsOf(
          withFields({ commercialMode: "sale", salePrice: null }),
          "salePrice"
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
      for (const [commercialMode, rentalPrice, salePrice] of [
        ["rental", 250, 0],
        ["sale", 0, 30000],
        ["both", 250, 30000],
      ] as const) {
        const parsed = createPropertySchema.parse(
          withFields({ commercialMode })
        )

        expect(parsed.rentalPrice).toBe(rentalPrice)
        expect(parsed.salePrice).toBe(salePrice)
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
          withFields({ commercialMode: "rental", salePrice: 0 }),
          "salePrice"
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
      expect(errorsOf(withFields({ salePrice: price }), "salePrice")).toEqual([
        message,
      ])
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

    test("hasRentalPrice et hasSalePrice disent quel prix le mode demande", () => {
      expect(
        PROPERTY_COMMERCIAL_MODES.map((mode) => [
          mode,
          hasRentalPrice(mode),
          hasSalePrice(mode),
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

  describe("carte du bien (`mapView`) : le repère, le centre et le zoom", () => {
    // Ce que renvoie la carte : rien n'est arrondi (centre pris sur une capture réelle du front).
    const MAP_VIEW = {
      x: -1265.41873,
      y: -812.7749,
      center: [-1266.28861003861, -811.585365853658],
      zoom: 5,
    }

    test("absent : pas de repère, `mapView` est nul", () => {
      expect(createPropertySchema.parse(VALID).mapView).toBeNull()
      expect(
        createPropertySchema.parse(withFields({ mapView: null })).mapView
      ).toBeNull()
    })

    test("tout ce que renvoie la carte est gardé tel quel, sans arrondi", () => {
      expect(
        createPropertySchema.parse(withFields({ mapView: MAP_VIEW })).mapView
      ).toEqual(MAP_VIEW)
    })

    test("le repère et la vue sont dans un seul objet : plus de champs `x` ni `y` à part", () => {
      const parsed = createPropertySchema.parse(
        withFields({ mapView: MAP_VIEW })
      )

      expect(parsed).not.toHaveProperty("x")
      expect(parsed).not.toHaveProperty("y")
    })

    test("rejouer la sortie donne la même sortie : le front envoie ce que le schéma a validé", () => {
      const once = createPropertySchema.parse(withFields({ mapView: MAP_VIEW }))

      expect(createPropertySchema.parse(once)).toEqual(once)
    })

    test("sans centre ni zoom (la carte n'a rien renvoyé) : centré sur le repère, zoom 4", () => {
      expect(
        createPropertySchema.parse(
          withFields({ mapView: { x: -1265.42, y: -812.77 } })
        ).mapView
      ).toEqual({
        x: -1265.42,
        y: -812.77,
        center: [-1265.42, -812.77],
        zoom: PROPERTY_MAP_DEFAULT_ZOOM,
      })
    })

    test("sans repère, rien n'est enregistré, même si la carte a rendu une vue", () => {
      for (const mapView of [
        { x: null, y: null },
        { center: [1, 2], zoom: 3 },
        { x: null, y: null, center: [1, 2], zoom: 3 },
      ]) {
        expect(
          createPropertySchema.parse(withFields({ mapView })).mapView
        ).toBeNull()
      }
    })

    test("une coordonnée sans l'autre est refusée sous celle qui manque", () => {
      expect(
        messagesAt(withFields({ mapView: { x: 10, y: null } }), "mapView.y")
      ).toEqual(["Renseignez les deux coordonnées."])
      expect(
        messagesAt(withFields({ mapView: { y: 10 } }), "mapView.x")
      ).toEqual(["Renseignez les deux coordonnées."])
    })

    test("le zoom est un entier de 1 à 6", () => {
      for (const zoom of [0, 7, 2.5]) {
        expect(
          messagesAt(
            withFields({ mapView: { ...MAP_VIEW, zoom } }),
            "mapView.zoom"
          )
        ).toEqual(["Zoom invalide."])
      }
      for (const zoom of [1, 6]) {
        expect(
          messagesAt(
            withFields({ mapView: { ...MAP_VIEW, zoom } }),
            "mapView.zoom"
          )
        ).toEqual([])
      }
    })

    test("refuse une coordonnée ou un centre hors de la carte", () => {
      const out = PROPERTY_COORDINATE_MAX + 1
      expect(
        messagesAt(
          withFields({ mapView: { ...MAP_VIEW, x: out } }),
          "mapView.x"
        )
      ).toEqual(["Coordonnée hors de la carte."])
      expect(
        messagesAt(
          withFields({ mapView: { ...MAP_VIEW, center: [0, out] } }),
          "mapView.center.1"
        )
      ).toEqual(["Coordonnée hors de la carte."])
    })

    test("refuse du texte : une coordonnée est un nombre", () => {
      expect(
        messagesAt(
          withFields({ mapView: { ...MAP_VIEW, x: "-1265.42" } }),
          "mapView.x"
        )
      ).toEqual(["Coordonnée invalide."])
    })

    test("un centre qui n'est pas un couple de nombres est refusé", () => {
      expect(
        messagesAt(
          withFields({ mapView: { ...MAP_VIEW, center: "abc" } }),
          "mapView.center"
        )
      ).toEqual(["Centre de la carte invalide."])
    })

    test("se modifie seule, et peut être retirée", () => {
      expect(updatePropertySchema.parse({ mapView: MAP_VIEW })).toEqual({
        mapView: MAP_VIEW,
      })
      expect(updatePropertySchema.parse({ mapView: null })).toEqual({
        mapView: null,
      })
      expect(
        updatePropertySchema.safeParse({ mapView: { x: 1 } }).success
      ).toBe(false)
    })
  })

  test("les erreurs inter-champs s'ajoutent à celles des champs vides : tout apparaît d'un coup", () => {
    const result = createPropertySchema.safeParse(
      withFields({
        name: "",
        chestType: "chest",
        chestCapacity: null,
        rentalPrice: null,
        salePrice: null,
      })
    )

    expect(result.success).toBe(false)
    expect(result.error?.issues.map((issue) => issue.path[0])).toEqual(
      expect.arrayContaining([
        "name",
        "chestCapacity",
        "rentalPrice",
        "salePrice",
      ])
    )
  })

  test("un bien meublé, avec coffre, en ligne mais indisponible, passe en entier", () => {
    const parsed = createPropertySchema.parse({
      ...VALID,
      isFurnished: true,
      chestType: "chest",
      chestCapacity: 250,
      description: "Villa contemporaine.",
      mapView: {
        x: -1265.42,
        y: -812.77,
        center: [-1265.42, -812.77],
        zoom: 4,
      },
      rentalPrice: 250,
      salePrice: 30000,
      isOnline: true,
      isAvailable: false,
    })

    expect(parsed).toMatchObject({
      isFurnished: true,
      mapView: { x: -1265.42, y: -812.77, zoom: 4 },
      chestCapacity: 250,
      rentalPrice: 250,
      salePrice: 30000,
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
    expect(updatePropertySchema.safeParse({ name: "   " }).success).toBe(false)
    expect(updatePropertySchema.safeParse({ tagline: "" }).success).toBe(false)
  })

  describe("photos : la liste entière voulue, dans l'ordre", () => {
    test("`photos` seul est une modification, et garde l'ordre envoyé", () => {
      expect(
        updatePropertySchema.parse({ photos: [{ id: "b" }, { id: "a" }] })
      ).toEqual({ photos: [{ id: "b" }, { id: "a" }] })
    })

    test("le nom et l'aperçu passent, le reste (rang…) est écarté", () => {
      expect(
        updatePropertySchema.parse({
          photos: [
            { id: "a", name: "salon.jpg", url: "https://x", position: 3 },
          ],
        })
      ).toEqual({ photos: [{ id: "a", name: "salon.jpg", url: "https://x" }] })
    })

    test("refuse une liste vide avec le message de la création, et un identifiant vide", () => {
      const empty = updatePropertySchema.safeParse({ photos: [] })
      expect(empty.success).toBe(false)
      expect(empty.error?.issues[0].message).toBe("Ajoutez au moins une photo.")
      expect(
        updatePropertySchema.safeParse({ photos: [{ id: " " }] }).success
      ).toBe(false)
    })

    test("absent, il n'apparaît pas : les photos ne bougent pas", () => {
      expect(
        updatePropertySchema.parse({ name: "Autre nom" })
      ).not.toHaveProperty("photos")
    })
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
