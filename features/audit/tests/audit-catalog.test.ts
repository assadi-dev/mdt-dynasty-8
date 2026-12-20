// @vitest-environment node
import { describe, expect, test } from "vitest"

import {
  AUDIT_ACTION_CATALOG,
  AUDIT_ACTIONS,
  AUDIT_CATEGORIES,
  AUDIT_FIELD_NATURES,
  AUDIT_FIELDS,
  AUDIT_KINDS,
  AUDIT_RESOURCES,
  AUDIT_RESTORABLE_RESOURCES,
  AUDIT_SYSTEM_ONLY_CATEGORIES,
  categoryOf,
  normalizeSearchText,
} from "../entities/audit-catalog"

describe("catalogue des actions", () => {
  test("chaque action est décrite, sur une ressource et une forme connues", () => {
    for (const action of AUDIT_ACTIONS) {
      const def = AUDIT_ACTION_CATALOG[action]
      expect(def, action).toBeDefined()
      expect(AUDIT_RESOURCES).toContain(def.resource)
      expect(AUDIT_KINDS).toContain(def.kind)
    }
  })

  test("la clé d'une action commence par sa ressource", () => {
    for (const action of AUDIT_ACTIONS) {
      expect(
        action.startsWith(`${AUDIT_ACTION_CATALOG[action].resource}.`)
      ).toBe(true)
    }
  })

  test("une action qui écrit des champs a une ressource qui en a", () => {
    for (const action of AUDIT_ACTIONS) {
      const { resource, kind } = AUDIT_ACTION_CATALOG[action]
      if (kind === "created" || kind === "updated" || kind === "deleted") {
        expect(
          Object.keys(AUDIT_FIELDS[resource]).length,
          action
        ).toBeGreaterThan(0)
      }
    }
  })

  test("chaque ressource a une entrée de champs, et chaque énumération ses libellés", () => {
    for (const resource of AUDIT_RESOURCES) {
      expect(AUDIT_FIELDS[resource]).toBeDefined()
      for (const [field, def] of Object.entries(AUDIT_FIELDS[resource])) {
        expect(AUDIT_FIELD_NATURES, `${resource}.${field}`).toContain(
          def.nature
        )
        expect(def.label.length).toBeGreaterThan(0)
        if (def.nature === "enum") {
          expect(
            Object.keys(def.options ?? {}).length,
            `${resource}.${field}`
          ).toBeGreaterThan(0)
        }
      }
    }
  })

  test("aucun secret dans les champs audités", () => {
    const keys = AUDIT_RESOURCES.flatMap((resource) =>
      Object.keys(AUDIT_FIELDS[resource])
    )
    for (const key of keys) {
      expect(key.toLowerCase()).not.toMatch(/password|token|secret|hash/)
    }
  })
})

describe("catalogue de l'équipe (employee)", () => {
  const EMPLOYEE_ACTIONS = AUDIT_ACTIONS.filter((action) =>
    action.startsWith("employee.")
  )

  test("cinq actions, toutes dans la catégorie « équipe »", () => {
    expect(EMPLOYEE_ACTIONS).toEqual([
      "employee.created",
      "employee.updated",
      "employee.deleted",
      "employee.suspended",
      "employee.suspension-lifted",
    ])
    for (const action of EMPLOYEE_ACTIONS) {
      expect(categoryOf(action)).toBe("team")
    }
  })

  test("une suspension et sa levée sont des événements, la fiche a les trois formes d'une ressource", () => {
    expect(AUDIT_ACTION_CATALOG["employee.created"].kind).toBe("created")
    expect(AUDIT_ACTION_CATALOG["employee.updated"].kind).toBe("updated")
    expect(AUDIT_ACTION_CATALOG["employee.deleted"].kind).toBe("deleted")
    expect(AUDIT_ACTION_CATALOG["employee.suspended"].kind).toBe("event")
    expect(AUDIT_ACTION_CATALOG["employee.suspension-lifted"].kind).toBe(
      "event"
    )
  })

  test("les champs de la fiche : le grade en référence, l'affectation, les secteurs et la photo en listes ; aucun e-mail", () => {
    const fields = AUDIT_FIELDS.employee
    expect(fields.roleId.nature).toBe("reference")
    expect(fields.zoneIds.nature).toBe("list")
    expect(fields.sectors.nature).toBe("list")
    expect(fields.photoId.nature).toBe("list")
    expect(Object.keys(fields)).not.toContain("email")
    expect(Object.keys(fields)).not.toContain("login")
  })

  test("une fiche supprimée ne se restaure pas encore (aucune feature n'a de `restore`)", () => {
    expect(AUDIT_RESTORABLE_RESOURCES).not.toContain("employee")
  })
})

describe("catalogue des rôles (role)", () => {
  test("trois actions, dans la catégorie « sécurité », aux trois formes d'une ressource", () => {
    const actions = AUDIT_ACTIONS.filter((action) => action.startsWith("role."))
    expect(actions).toEqual(["role.created", "role.updated", "role.deleted"])
    for (const action of actions) expect(categoryOf(action)).toBe("security")
    expect(AUDIT_ACTION_CATALOG["role.created"].kind).toBe("created")
    expect(AUDIT_ACTION_CATALOG["role.updated"].kind).toBe("updated")
    expect(AUDIT_ACTION_CATALOG["role.deleted"].kind).toBe("deleted")
  })

  test("les champs d'un rôle : le nom, le rang, les permissions en liste", () => {
    expect(Object.keys(AUDIT_FIELDS.role)).toEqual([
      "name",
      "rank",
      "permissions",
    ])
    expect(AUDIT_FIELDS.role.permissions.nature).toBe("list")
  })

  test("un rôle supprimé ne se restaure pas encore", () => {
    expect(AUDIT_RESTORABLE_RESOURCES).not.toContain("role")
  })
})

describe("catalogue des paramètres : les secteurs (zone)", () => {
  test("trois actions, dans la catégorie « paramètres », aux trois formes d'une ressource", () => {
    const actions = AUDIT_ACTIONS.filter((action) => action.startsWith("zone."))
    expect(actions).toEqual(["zone.created", "zone.updated", "zone.deleted"])
    for (const action of actions) expect(categoryOf(action)).toBe("settings")
    expect(AUDIT_ACTION_CATALOG["zone.created"].kind).toBe("created")
    expect(AUDIT_ACTION_CATALOG["zone.updated"].kind).toBe("updated")
    expect(AUDIT_ACTION_CATALOG["zone.deleted"].kind).toBe("deleted")
  })

  test("les champs d'un secteur : le nom et la description", () => {
    expect(Object.keys(AUDIT_FIELDS.zone)).toEqual(["name", "description"])
  })

  test("un secteur supprimé ne se restaure pas", () => {
    expect(AUDIT_RESTORABLE_RESOURCES).not.toContain("zone")
  })
})

describe("catalogue des paramètres : les marges (transaction-type)", () => {
  test("trois actions, dans la catégorie « paramètres », aux trois formes d'une ressource", () => {
    const actions = AUDIT_ACTIONS.filter((action) =>
      action.startsWith("transaction-type.")
    )
    expect(actions).toEqual([
      "transaction-type.created",
      "transaction-type.updated",
      "transaction-type.deleted",
    ])
    for (const action of actions) expect(categoryOf(action)).toBe("settings")
    expect(AUDIT_ACTION_CATALOG["transaction-type.created"].kind).toBe(
      "created"
    )
    expect(AUDIT_ACTION_CATALOG["transaction-type.updated"].kind).toBe(
      "updated"
    )
    expect(AUDIT_ACTION_CATALOG["transaction-type.deleted"].kind).toBe(
      "deleted"
    )
  })

  test("les champs d'une marge : nom, pourcentage, sens, mode, secteur en référence", () => {
    const fields = AUDIT_FIELDS["transaction-type"]
    expect(Object.keys(fields)).toEqual([
      "name",
      "value",
      "operator",
      "commercialMode",
      "zoneId",
    ])
    expect(fields.value.nature).toBe("percent")
    expect(fields.zoneId.nature).toBe("reference")
  })

  test("une marge supprimée ne se restaure pas, et ne se confond pas avec une transaction", () => {
    expect(AUDIT_RESTORABLE_RESOURCES).not.toContain("transaction-type")
    expect(AUDIT_ACTIONS.filter((a) => a.startsWith("transaction."))).toEqual([
      "transaction.created",
      "transaction.updated",
      "transaction.deleted",
      "transaction.restored",
    ])
  })
})

describe("catalogue des paramètres : les taxes (tax)", () => {
  test("trois actions, dans la catégorie « paramètres », aux trois formes d'une ressource", () => {
    const actions = AUDIT_ACTIONS.filter((action) => action.startsWith("tax."))
    expect(actions).toEqual(["tax.created", "tax.updated", "tax.deleted"])
    for (const action of actions) expect(categoryOf(action)).toBe("settings")
    expect(AUDIT_ACTION_CATALOG["tax.created"].kind).toBe("created")
    expect(AUDIT_ACTION_CATALOG["tax.updated"].kind).toBe("updated")
    expect(AUDIT_ACTION_CATALOG["tax.deleted"].kind).toBe("deleted")
  })

  test("la valeur s'écrit selon le type : un montant en dollars, un taux en pourcentage", () => {
    const fields = AUDIT_FIELDS.tax
    expect(Object.keys(fields)).toEqual([
      "name",
      "type",
      "amount",
      "rate",
      "description",
    ])
    expect(fields.amount.nature).toBe("money")
    expect(fields.rate.nature).toBe("percent")
    expect(fields.type.options).toEqual({
      fixed: "Fixe",
      percent: "Pourcentage",
    })
  })

  test("une taxe supprimée ne se restaure pas", () => {
    expect(AUDIT_RESTORABLE_RESOURCES).not.toContain("tax")
  })
})

describe("catalogue de l'agence : les décorateurs (decorator)", () => {
  test("trois actions, dans la catégorie « agence », aux trois formes d'une ressource", () => {
    const actions = AUDIT_ACTIONS.filter((action) =>
      action.startsWith("decorator.")
    )
    expect(actions).toEqual([
      "decorator.created",
      "decorator.updated",
      "decorator.deleted",
    ])
    for (const action of actions) expect(categoryOf(action)).toBe("agency")
    expect(AUDIT_ACTION_CATALOG["decorator.created"].kind).toBe("created")
    expect(AUDIT_ACTION_CATALOG["decorator.updated"].kind).toBe("updated")
    expect(AUDIT_ACTION_CATALOG["decorator.deleted"].kind).toBe("deleted")
  })

  test("les champs d'un décorateur : sept textes, la photo et les réalisations en listes", () => {
    const fields = AUDIT_FIELDS.decorator
    expect(Object.keys(fields)).toEqual([
      "firstName",
      "lastName",
      "phone",
      "email",
      "experience",
      "averageCreationTime",
      "decorationType",
      "photoId",
      "works",
    ])
    expect(fields.photoId.nature).toBe("list")
    expect(fields.works.nature).toBe("list")
  })

  test("un décorateur supprimé ne se restaure pas encore", () => {
    expect(AUDIT_RESTORABLE_RESOURCES).not.toContain("decorator")
  })
})

describe("catalogue de l'agence : la galerie (gallery)", () => {
  test("une seule action, `gallery.updated`, dans la catégorie « agence »", () => {
    const actions = AUDIT_ACTIONS.filter((action) =>
      action.startsWith("gallery.")
    )
    expect(actions).toEqual(["gallery.updated"])
    expect(categoryOf("gallery.updated")).toBe("agency")
    expect(AUDIT_ACTION_CATALOG["gallery.updated"].kind).toBe("updated")
  })

  test("les champs : trois listes, et l'ordre des catégories et des biens (valeurs structurées)", () => {
    const fields = AUDIT_FIELDS.gallery
    expect(Object.keys(fields)).toEqual([
      "categories",
      "hiddenCategories",
      "properties",
      "categoryOrder",
      "propertyOrder",
    ])
    expect(fields.categories.nature).toBe("list")
    expect(fields.properties.nature).toBe("list")
    expect(fields.categoryOrder.nature).toBe("json")
    expect(fields.propertyOrder.nature).toBe("json")
  })
})

describe("catalogue de l'agence : les biens d'exception (featured-property)", () => {
  test("une seule action, `featured-property.updated`, dans la catégorie « agence »", () => {
    const actions = AUDIT_ACTIONS.filter((action) =>
      action.startsWith("featured-property.")
    )
    expect(actions).toEqual(["featured-property.updated"])
    expect(categoryOf("featured-property.updated")).toBe("agency")
    expect(AUDIT_ACTION_CATALOG["featured-property.updated"].kind).toBe(
      "updated"
    )
  })

  test("les champs : la liste des biens, leur ordre et le bien de la grande carte", () => {
    const fields = AUDIT_FIELDS["featured-property"]
    expect(Object.keys(fields)).toEqual(["properties", "order", "mainProperty"])
    expect(fields.properties.nature).toBe("list")
    expect(fields.order.nature).toBe("json")
    expect(fields.mainProperty.nature).toBe("reference")
  })
})

describe("catalogue de l'agence : les liens utiles (link)", () => {
  test("trois actions, aux trois formes d'une ressource, dont la catégorie dépend de la portée du lien", () => {
    const actions = AUDIT_ACTIONS.filter((action) => action.startsWith("link."))
    expect(actions).toEqual(["link.created", "link.updated", "link.deleted"])
    expect(AUDIT_ACTION_CATALOG["link.created"].kind).toBe("created")
    expect(AUDIT_ACTION_CATALOG["link.updated"].kind).toBe("updated")
    expect(AUDIT_ACTION_CATALOG["link.deleted"].kind).toBe("deleted")
  })

  test("un lien de l'agence est de l'« agence », un favori personnel est « privé »", () => {
    for (const action of [
      "link.created",
      "link.updated",
      "link.deleted",
    ] as const) {
      expect(categoryOf(action, { linkScope: "agency" })).toBe("agency")
      expect(categoryOf(action, { linkScope: "personal" })).toBe("private")
    }
  })

  test("sans portée, la catégorie manque : l'écriture refuse la ligne plutôt que de la ranger au hasard", () => {
    expect(categoryOf("link.created")).toBeNull()
    expect(categoryOf("link.updated", { linkScope: "autre" })).toBeNull()
  })

  test("« privé » est réservée au rôle système", () => {
    expect(AUDIT_SYSTEM_ONLY_CATEGORIES).toEqual(["private"])
    expect(AUDIT_CATEGORIES).toContain("private")
  })

  test("les champs d'un lien : titre, description, adresse, portée", () => {
    expect(Object.keys(AUDIT_FIELDS.link)).toEqual([
      "title",
      "description",
      "url",
      "isPublic",
    ])
    expect(AUDIT_FIELDS.link.isPublic.nature).toBe("boolean")
  })

  test("un lien supprimé ne se restaure pas", () => {
    expect(AUDIT_RESTORABLE_RESOURCES).not.toContain("link")
  })
})

describe("catalogue des paramètres : les types et catégories de biens", () => {
  test("trois actions chacun, dans la catégorie « paramètres », aux trois formes d'une ressource", () => {
    for (const resource of ["property-type", "property-category"] as const) {
      const actions = AUDIT_ACTIONS.filter((action) =>
        action.startsWith(`${resource}.`)
      )
      expect(actions).toEqual([
        `${resource}.created`,
        `${resource}.updated`,
        `${resource}.deleted`,
      ])
      for (const action of actions) expect(categoryOf(action)).toBe("settings")
      expect(Object.keys(AUDIT_FIELDS[resource])).toEqual(["name", "isVisible"])
      expect(AUDIT_RESTORABLE_RESOURCES).not.toContain(resource)
    }
  })
})

describe("categoryOf", () => {
  test("la catégorie de l'action, quand elle est fixe", () => {
    expect(categoryOf("client.updated")).toBe("client")
    expect(categoryOf("account.sign-in")).toBe("account")
    expect(categoryOf("property.deleted")).toBe("property")
  })

  test("une transaction est une vente ou une location selon son mode", () => {
    expect(categoryOf("transaction.created", { commercialMode: "sale" })).toBe(
      "sale"
    )
    expect(
      categoryOf("transaction.updated", { commercialMode: "rental" })
    ).toBe("rental")
  })

  test("null quand une transaction n'a pas de mode connu", () => {
    expect(categoryOf("transaction.created")).toBeNull()
    expect(
      categoryOf("transaction.deleted", { commercialMode: "both" })
    ).toBeNull()
  })

  test("toutes les catégories rendues sont dans le catalogue", () => {
    for (const action of AUDIT_ACTIONS) {
      const category = categoryOf(action, {
        commercialMode: "sale",
        linkScope: "agency",
      })
      expect(AUDIT_CATEGORIES).toContain(category)
    }
  })
})

describe("normalizeSearchText", () => {
  test("sans casse ni accents, espaces réduits", () => {
    expect(normalizeSearchText("  Villa  ÉCLIPSE   Tower ")).toBe(
      "villa eclipse tower"
    )
    expect(normalizeSearchText("Hélène Müller")).toBe("helene muller")
  })

  test("un texte vide reste vide", () => {
    expect(normalizeSearchText("   ")).toBe("")
  })
})
