// @vitest-environment node
import { describe, expect, test } from "vitest"

import {
  auditChanges,
  auditValues,
  diffBlocks,
  markdownBlocks,
} from "../entities/audit-diff"

describe("auditChanges : champs simples", () => {
  test("l'ancienne et la nouvelle valeur de chaque champ qui change", () => {
    const changes = auditChanges(
      "client",
      { firstName: "Lester", phone: "555-1111", isDead: false },
      { firstName: "Lester", phone: "555-2222", isDead: true }
    )
    expect(changes).toEqual([
      { field: "phone", from: "555-1111", to: "555-2222" },
      { field: "isDead", from: false, to: true },
    ])
  })

  test("un pourcentage et un secteur (référence) d'une marge : l'ancienne et la nouvelle valeur", () => {
    expect(
      auditChanges(
        "transaction-type",
        {
          name: "Location LS",
          value: 20,
          operator: "decrease",
          zoneId: { id: "z1", label: "Nord" },
        },
        {
          name: "Location LS",
          value: 25,
          operator: "increase",
          zoneId: { id: "z1", label: "Nord (renommé)" },
        }
      )
    ).toEqual([
      { field: "value", from: 20, to: 25 },
      { field: "operator", from: "decrease", to: "increase" },
    ])
  })

  test("rien n'a changé : liste vide, donc aucune ligne à écrire", () => {
    expect(
      auditChanges("client", { firstName: "Lester" }, { firstName: "Lester" })
    ).toEqual([])
  })

  test("seuls les champs que `after` porte sont comparés (modification partielle)", () => {
    const changes = auditChanges(
      "client",
      { firstName: "Lester", lastName: "Crest" },
      { lastName: "Crest-Jones" }
    )
    expect(changes).toEqual([
      { field: "lastName", from: "Crest", to: "Crest-Jones" },
    ])
  })

  test("un champ vide et un champ absent sont la même chose", () => {
    expect(auditChanges("client", { phone: null }, { phone: "" })).toEqual([])
    expect(auditChanges("client", {}, { phone: "   " })).toEqual([])
    expect(auditChanges("client", { phone: "555-1" }, { phone: "" })).toEqual([
      { field: "phone", from: "555-1", to: null },
    ])
  })

  test("les espaces autour d'un texte ne sont pas un changement", () => {
    expect(
      auditChanges("client", { firstName: "Lester" }, { firstName: " Lester " })
    ).toEqual([])
  })

  test("un champ absent de l'ancien objet vaut null", () => {
    expect(auditChanges("client", {}, { isDead: false })).toEqual([
      { field: "isDead", from: null, to: false },
    ])
  })

  test("0 et false sont des valeurs, pas des absences", () => {
    expect(
      auditChanges("property", { rentalPrice: 0 }, { rentalPrice: 0 })
    ).toEqual([])
    expect(
      auditChanges("property", { rentalPrice: 100 }, { rentalPrice: 0 })
    ).toEqual([{ field: "rentalPrice", from: 100, to: 0 }])
  })

  test("une énumération se compare par son code", () => {
    expect(
      auditChanges(
        "transaction",
        { status: "ongoing" },
        { status: "terminated" }
      )
    ).toEqual([{ field: "status", from: "ongoing", to: "terminated" }])
  })

  test("les champs inconnus du catalogue sont ignorés (aucun secret n'entre)", () => {
    expect(
      auditChanges(
        "client",
        { firstName: "A" },
        { firstName: "A", password: "x", token: "y" }
      )
    ).toEqual([])
  })

  test("les changements suivent l'ordre du catalogue, pas celui de l'objet", () => {
    const changes = auditChanges(
      "client",
      {},
      { isDead: true, phone: "555-1", firstName: "A" }
    )
    expect(changes.map((change) => change.field)).toEqual([
      "firstName",
      "phone",
      "isDead",
    ])
  })

  test("une valeur structurée se compare sans tenir compte de l'ordre des clés", () => {
    const view = { x: 1, y: 2, zoom: 4 }
    expect(
      auditChanges(
        "property",
        { mapView: view },
        { mapView: { zoom: 4, y: 2, x: 1 } }
      )
    ).toEqual([])
    expect(
      auditChanges(
        "property",
        { mapView: view },
        { mapView: { ...view, x: 9 } }
      )
    ).toEqual([{ field: "mapView", from: view, to: { ...view, x: 9 } }])
  })
})

describe("auditChanges : références", () => {
  const appartement = { id: "t1", label: "Appartement" }
  const duplex = { id: "t2", label: "Duplex" }

  test("la référence est comparée par son identifiant, le nom est figé", () => {
    expect(
      auditChanges("property", { typeId: appartement }, { typeId: duplex })
    ).toEqual([{ field: "typeId", from: appartement, to: duplex }])
  })

  test("le même identifiant sous un autre nom n'est pas un changement", () => {
    expect(
      auditChanges(
        "property",
        { typeId: appartement },
        { typeId: { id: "t1", label: "Appart." } }
      )
    ).toEqual([])
  })

  test("une référence retirée vaut null", () => {
    expect(
      auditChanges("property", { typeId: appartement }, { typeId: null })
    ).toEqual([{ field: "typeId", from: appartement, to: null }])
  })

  test("un nom manquant retombe sur l'identifiant", () => {
    expect(auditChanges("property", {}, { typeId: { id: "t9" } })).toEqual([
      { field: "typeId", from: null, to: { id: "t9", label: "t9" } },
    ])
  })
})

describe("auditChanges : listes (photos)", () => {
  const a = { id: "m1", name: "salon-01.jpg" }
  const b = { id: "m2", name: "terrasse.jpg" }
  const c = { id: "m3", name: "cuisine.jpg" }

  test("ce qui est ajouté et retiré, par identifiant", () => {
    expect(
      auditChanges("property", { photos: [a, b] }, { photos: [b, c] })
    ).toEqual([{ field: "photos", added: [c], removed: [a] }])
  })

  test("un simple changement d'ordre n'est pas une modification", () => {
    expect(
      auditChanges("property", { photos: [a, b] }, { photos: [b, a] })
    ).toEqual([])
  })

  test("les doublons d'identifiant comptent une fois, un nom manquant retombe sur l'id", () => {
    expect(
      auditChanges(
        "property",
        { photos: [] },
        { photos: [a, { id: "m1", name: "autre.jpg" }, { id: "m9" }] }
      )
    ).toEqual([
      { field: "photos", added: [a, { id: "m9", name: "m9" }], removed: [] },
    ])
  })
})

describe("auditChanges : texte riche (la description d'un bien)", () => {
  test("les blocs retirés et ajoutés, avec l'ampleur en caractères", () => {
    const changes = auditChanges(
      "property",
      { description: "Villa avec vue sur la mer, deux chambres." },
      {
        description:
          "Villa de 320 m² avec vue sur la mer, **trois chambres** et piscine.\n\n## Équipements\n\n- Garage de quatre places",
      }
    )
    expect(changes).toHaveLength(1)
    const change = changes[0] as {
      field: string
      chars: { from: number; to: number }
      removed: string[]
      added: string[]
    }
    expect(change.field).toBe("description")
    expect(change.removed).toEqual([
      "Villa avec vue sur la mer, deux chambres.",
    ])
    expect(change.added).toEqual([
      "Villa de 320 m² avec vue sur la mer, **trois chambres** et piscine.",
      "## Équipements",
      "- Garage de quatre places",
    ])
    // Le texte lu, sans la syntaxe Markdown (les `**` ne comptent pas).
    expect(change.chars.from).toBe(
      "Villa avec vue sur la mer, deux chambres.".length
    )
    expect(change.chars.to).toBeGreaterThan(change.chars.from)
    expect(change.chars.to).not.toBe(
      "Villa de 320 m² avec vue sur la mer, **trois chambres** et piscine."
        .length +
        "## Équipements".length +
        "- Garage de quatre places".length
    )
  })

  test("le même texte : aucun changement", () => {
    expect(
      auditChanges(
        "property",
        { description: "Un texte." },
        { description: "Un texte." }
      )
    ).toEqual([])
  })

  test("des sauts de ligne ou des espaces en plus ne sont pas un changement", () => {
    expect(
      auditChanges(
        "property",
        { description: "Un.\n\nDeux." },
        { description: "  Un.\r\n\r\n\r\n\r\nDeux.  " }
      )
    ).toEqual([])
  })

  test("description vide puis remplie : que des blocs ajoutés", () => {
    const [change] = auditChanges(
      "property",
      { description: "" },
      { description: "Appartement lumineux.\n\n- Ascenseur privé" }
    )
    expect(change).toMatchObject({
      field: "description",
      removed: [],
      added: ["Appartement lumineux.", "- Ascenseur privé"],
    })
    expect((change as { chars: { from: number } }).chars.from).toBe(0)
  })

  test("description effacée : que des blocs retirés, 0 caractère", () => {
    const [change] = auditChanges(
      "property",
      { description: "Appartement lumineux." },
      { description: "" }
    )
    expect(change).toMatchObject({
      field: "description",
      removed: ["Appartement lumineux."],
      added: [],
      chars: { to: 0 },
    })
  })

  test("un changement de mise en forme seule reste visible", () => {
    const [change] = auditChanges(
      "property",
      { description: "Au dernier étage." },
      { description: "Au **dernier étage**." }
    )
    expect(change).toMatchObject({
      removed: ["Au dernier étage."],
      added: ["Au **dernier étage**."],
    })
    expect((change as { chars: { from: number; to: number } }).chars.from).toBe(
      (change as { chars: { from: number; to: number } }).chars.to
    )
  })

  test("aucune limite de longueur : un très long texte passe entier", () => {
    const long = "mot ".repeat(50_000).trim()
    const [change] = auditChanges(
      "property",
      { description: "" },
      { description: long }
    )
    expect((change as { added: string[] }).added[0]).toHaveLength(long.length)
  })
})

describe("markdownBlocks", () => {
  test("paragraphes, titres et éléments de liste", () => {
    expect(
      markdownBlocks(
        "Intro sur\ndeux lignes.\n\n## Équipements\n- Garage\n- Coffre\n\nFin."
      )
    ).toEqual([
      "Intro sur\ndeux lignes.",
      "## Équipements",
      "- Garage",
      "- Coffre",
      "Fin.",
    ])
  })

  test("un élément de liste garde ses lignes de suite et sa liste numérotée", () => {
    expect(markdownBlocks("1. Premier\n   suite\n2. Second")).toEqual([
      "1. Premier\n   suite",
      "2. Second",
    ])
  })

  test("un texte vide n'a pas de bloc", () => {
    expect(markdownBlocks("")).toEqual([])
    expect(markdownBlocks("\n\n  \n")).toEqual([])
  })
})

describe("diffBlocks", () => {
  test("seuls les blocs qui changent, dans l'ordre du texte", () => {
    expect(diffBlocks(["a", "b", "c"], ["a", "x", "c", "d"])).toEqual({
      removed: ["b"],
      added: ["x", "d"],
    })
  })

  test("des blocs déplacés sont retirés puis ajoutés", () => {
    expect(diffBlocks(["a", "b"], ["b", "a"])).toEqual({
      removed: ["a"],
      added: ["a"],
    })
  })

  test("des blocs répétés sont comptés un par un", () => {
    expect(diffBlocks(["a", "a", "b"], ["a", "b"])).toEqual({
      removed: ["a"],
      added: [],
    })
  })

  test("deux listes identiques : rien", () => {
    expect(diffBlocks(["a", "b"], ["a", "b"])).toEqual({
      removed: [],
      added: [],
    })
  })
})

describe("auditValues : la saisie d'une création, l'instantané d'une suppression", () => {
  test("les champs du catalogue renseignés, sans les champs vides", () => {
    expect(
      auditValues("client", {
        firstName: "Lester",
        lastName: "Crest",
        phone: "",
        gender: "male",
        isDead: false,
        password: "x",
      })
    ).toEqual({
      firstName: "Lester",
      lastName: "Crest",
      gender: "male",
      isDead: false,
    })
  })

  test("un texte riche est son Markdown en entier, une liste ses éléments, une référence son nom figé", () => {
    expect(
      auditValues("property", {
        name: "Villa Vespucci",
        typeId: { id: "t1", label: "Villa" },
        description: "Villa moderne.\n\n- Garage",
        photos: [{ id: "m1", name: "a.jpg" }],
        address: null,
        rentalPrice: 0,
      })
    ).toEqual({
      name: "Villa Vespucci",
      typeId: { id: "t1", label: "Villa" },
      description: "Villa moderne.\n\n- Garage",
      photos: [{ id: "m1", name: "a.jpg" }],
      rentalPrice: 0,
    })
  })

  test("une liste vide n'est pas une saisie", () => {
    expect(auditValues("property", { photos: [] })).toEqual({})
  })
})
