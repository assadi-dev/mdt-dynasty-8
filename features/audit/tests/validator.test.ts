// @vitest-environment node
import { describe, expect, test } from "vitest"

import { auditValidator } from "../dto/validator"

describe("validateListMyActivities", () => {
  test("applique les défauts : toutes les catégories, sans période, première page", () => {
    const result = auditValidator.validateListMyActivities({})
    expect(result.data).toEqual({ types: [], search: "", offset: 0 })
  })

  test("retire les espaces autour de la recherche", () => {
    const result = auditValidator.validateListMyActivities({
      search: "  villa ",
    })
    expect(result.data?.search).toBe("villa")
  })

  test("les catégories se choisissent à plusieurs", () => {
    const result = auditValidator.validateListMyActivities({
      types: ["sale", "rental"],
    })
    expect(result.data?.types).toEqual(["sale", "rental"])
  })

  test("refuse une catégorie inconnue (l'équipe, la sécurité, les paramètres, l'agence et le privé ne sont pas au profil), un décalage négatif", () => {
    for (const types of [
      ["x"],
      ["team"],
      ["security"],
      ["settings"],
      ["agency"],
      ["private"],
      "sale",
    ]) {
      expect(auditValidator.validateListMyActivities({ types }).success).toBe(
        false
      )
    }
    expect(
      auditValidator.validateListMyActivities({ offset: -1 }).success
    ).toBe(false)
  })

  test("la période est une plage de jours : une borne seule suffit, vide n'en pose pas", () => {
    expect(
      auditValidator.validateListMyActivities({
        from: "2026-11-16",
        to: "2026-11-22",
      }).data
    ).toMatchObject({ from: "2026-11-16", to: "2026-11-22" })
    expect(
      auditValidator.validateListMyActivities({ from: "2026-11-16" }).data?.to
    ).toBeUndefined()
    expect(
      auditValidator.validateListMyActivities({ from: "", to: "" }).data
    ).toMatchObject({ from: undefined, to: undefined })
  })

  test("refuse un jour qui n'existe pas, un mauvais format, un début après la fin", () => {
    for (const range of [
      { from: "2026-02-31" },
      { from: "16/11/2026" },
      { to: "demain" },
      { from: "2026-11-22", to: "2026-11-16" },
    ]) {
      expect(auditValidator.validateListMyActivities(range).success).toBe(false)
    }
  })

  test("refuse une recherche trop longue", () => {
    const result = auditValidator.validateListMyActivities({
      search: "a".repeat(101),
    })
    expect(result.success).toBe(false)
  })
})

describe("validateActivitySummary", () => {
  test("sans plage : aucune borne ; une plage de jours valide", () => {
    expect(auditValidator.validateActivitySummary({}).data).toEqual({})
    expect(
      auditValidator.validateActivitySummary({
        from: "2026-11-16",
        to: "2026-11-22",
      }).data
    ).toEqual({ from: "2026-11-16", to: "2026-11-22" })
  })

  test("refuse un jour invalide ou un début après la fin", () => {
    expect(auditValidator.validateActivitySummary({ from: "x" }).success).toBe(
      false
    )
    expect(
      auditValidator.validateActivitySummary({
        from: "2026-11-22",
        to: "2026-11-16",
      }).success
    ).toBe(false)
  })
})

describe("validateRecord", () => {
  const created = {
    authorId: "emp-1",
    action: "client.created",
    data: { input: { firstName: "Lester" } },
  }

  test("applique les défauts : cible, lot et termes de recherche vides, données en version 1", () => {
    const result = auditValidator.validateRecord({
      authorId: null,
      action: "account.sign-in",
    })
    expect(result.data).toEqual({
      authorId: null,
      action: "account.sign-in",
      targetId: null,
      targetLabel: null,
      batchId: null,
      searchTerms: [],
      data: { v: 1 },
    })
  })

  test("retire les espaces du nom de la cible ; un nom vide vaut null", () => {
    expect(
      auditValidator.validateRecord({
        ...created,
        targetLabel: "  Lester Crest ",
      }).data?.targetLabel
    ).toBe("Lester Crest")
    expect(
      auditValidator.validateRecord({ ...created, targetLabel: "   " }).data
        ?.targetLabel
    ).toBeNull()
  })

  test("refuse une action inconnue", () => {
    expect(
      auditValidator.validateRecord({ ...created, action: "client.exploded" })
        .success
    ).toBe(false)
  })

  test("une création porte sa saisie", () => {
    expect(auditValidator.validateRecord(created).success).toBe(true)
    expect(
      auditValidator.validateRecord({ authorId: "e", action: "client.created" })
        .success
    ).toBe(false)
  })

  test("une modification porte au moins un changement", () => {
    const base = { authorId: "e", action: "client.updated" }
    expect(auditValidator.validateRecord(base).success).toBe(false)
    expect(
      auditValidator.validateRecord({ ...base, data: { changes: [] } }).success
    ).toBe(false)
    expect(
      auditValidator.validateRecord({
        ...base,
        data: { changes: [{ field: "phone", from: "1", to: "2" }] },
      }).success
    ).toBe(true)
  })

  test("une suppression porte son instantané", () => {
    const base = { authorId: "e", action: "client.deleted" }
    expect(auditValidator.validateRecord(base).success).toBe(false)
    expect(
      auditValidator.validateRecord({
        ...base,
        data: { snapshot: { firstName: "L" } },
      }).success
    ).toBe(true)
  })

  test("une transaction porte son mode (vente ou location)", () => {
    const base = {
      authorId: "e",
      action: "transaction.created",
      data: { input: { total: 1 } },
    }
    expect(auditValidator.validateRecord(base).success).toBe(false)
    expect(
      auditValidator.validateRecord({
        ...base,
        data: { ...base.data, context: { commercialMode: "both" } },
      }).success
    ).toBe(false)
    expect(
      auditValidator.validateRecord({
        ...base,
        data: { ...base.data, context: { commercialMode: "sale" } },
      }).success
    ).toBe(true)
  })

  test("les trois formes d'un changement sont acceptées, une forme bancale est refusée", () => {
    const changes = [
      { field: "salePrice", from: 1, to: 2 },
      {
        field: "description",
        chars: { from: 3, to: 5 },
        removed: ["a"],
        added: ["b", "c"],
      },
      { field: "photos", added: [{ id: "m1", name: "a.jpg" }], removed: [] },
    ]
    const base = { authorId: "e", action: "property.updated" }
    expect(
      auditValidator.validateRecord({ ...base, data: { changes } }).success
    ).toBe(true)
    expect(
      auditValidator.validateRecord({
        ...base,
        data: { changes: [{ field: "x" }] },
      }).success
    ).toBe(false)
  })

  test("aucune limite de longueur : un nom de cible et des données très longs passent", () => {
    const long = "x".repeat(1_000_000)
    const result = auditValidator.validateRecord({
      ...created,
      targetLabel: long,
      data: { input: { description: long } },
    })
    expect(result.success).toBe(true)
    expect(result.data?.targetLabel).toHaveLength(long.length)
  })
})

describe("validateList : les filtres du journal", () => {
  test("applique les défauts : première page, 25 lignes, la date décroissante", () => {
    const result = auditValidator.validateList({})
    expect(result.data).toMatchObject({
      page: 1,
      pageSize: 25,
      search: "",
      orderBy: "createdAt",
      orderDirection: "desc",
    })
    expect(result.data?.from).toBeUndefined()
    expect(result.data?.authorIds).toBeUndefined()
  })

  test("se trie par chaque colonne de la page, dans les deux sens", () => {
    for (const orderBy of [
      "createdAt",
      "author",
      "action",
      "category",
      "targetLabel",
    ]) {
      expect(
        auditValidator.validateList({ orderBy, orderDirection: "asc" }).data
      ).toMatchObject({
        orderBy,
        orderDirection: "asc",
      })
    }
    expect(auditValidator.validateList({ orderBy: "searchText" }).success).toBe(
      false
    )
  })

  test("la période : deux jours, bornes comprises", () => {
    const result = auditValidator.validateList({
      from: "2026-11-16",
      to: "2026-11-20",
    })
    expect(result.data).toMatchObject({ from: "2026-11-16", to: "2026-11-20" })
  })

  test("une borne seule suffit, une borne vide n'en pose pas", () => {
    expect(auditValidator.validateList({ from: "2026-11-16" }).success).toBe(
      true
    )
    expect(auditValidator.validateList({ from: "" }).data?.from).toBeUndefined()
  })

  test("refuse un jour mal écrit ou inexistant, et une période à l'envers", () => {
    expect(auditValidator.validateList({ from: "16/11/2026" }).success).toBe(
      false
    )
    expect(auditValidator.validateList({ to: "2026-02-31" }).success).toBe(
      false
    )
    expect(
      auditValidator.validateList({ from: "2026-11-20", to: "2026-11-16" })
        .success
    ).toBe(false)
  })

  test("les auteurs : un tableau ou une liste séparée par des virgules", () => {
    expect(
      auditValidator.validateList({ authorIds: "a, b ,a" }).data?.authorIds
    ).toEqual(["a", "b"])
    expect(
      auditValidator.validateList({ authorIds: ["x"] }).data?.authorIds
    ).toEqual(["x"])
    expect(auditValidator.validateList({ authorIds: "" }).success).toBe(false)
  })

  test("les catégories, ressources et actions doivent exister", () => {
    expect(
      auditValidator.validateList({ categories: "sale,rental" }).data
        ?.categories
    ).toEqual(["sale", "rental"])
    expect(
      auditValidator.validateList({ categories: "sale,nope" }).success
    ).toBe(false)
    expect(
      auditValidator.validateList({ resources: "client,property" }).success
    ).toBe(true)
    expect(auditValidator.validateList({ resources: "ghost" }).success).toBe(
      false
    )
    expect(
      auditValidator.validateList({ actions: "client.deleted" }).success
    ).toBe(true)
    expect(
      auditValidator.validateList({ actions: "client.exploded" }).success
    ).toBe(false)
  })

  test("la cible, le lot et « à restaurer »", () => {
    const result = auditValidator.validateList({
      targetId: "c1",
      batchId: "b1",
      restorable: "true",
    })
    expect(result.data).toMatchObject({
      targetId: "c1",
      batchId: "b1",
      restorable: true,
    })
    expect(
      auditValidator.validateList({ restorable: "peut-être" }).success
    ).toBe(false)
    expect(auditValidator.validateList({ targetId: " " }).success).toBe(false)
  })

  test("la recherche : espaces retirés, 100 caractères au plus", () => {
    expect(
      auditValidator.validateList({ search: "  villa " }).data?.search
    ).toBe("villa")
    expect(
      auditValidator.validateList({ search: "a".repeat(101) }).success
    ).toBe(false)
  })

  test("refuse une page ou une taille de page invalides", () => {
    expect(auditValidator.validateList({ page: "0" }).success).toBe(false)
    expect(auditValidator.validateList({ pageSize: "1000" }).success).toBe(
      false
    )
  })
})
