import { describe, expect, test } from "vitest"

import {
  auditChangeViews,
  auditContext,
  auditEntryViews,
  auditFieldLabel,
  auditKindOf,
  auditCreatedClient,
  auditReferenceLabel,
  auditSummary,
  auditTargetLabel,
  auditTitle,
} from "../entities/audit-view"

describe("auditTitle", () => {
  test("le titre de l'action, pris dans le catalogue", () => {
    expect(auditTitle("client.updated")).toBe("Client modifié")
    expect(auditTitle("property.deleted")).toBe("Bien supprimé")
    expect(auditTitle("account.sign-in")).toBe("Connexion")
  })

  test("une transaction dit son mode : vente ou location", () => {
    expect(auditTitle("transaction.created", { commercialMode: "sale" })).toBe(
      "Vente ajoutée"
    )
    expect(
      auditTitle("transaction.updated", { commercialMode: "rental" })
    ).toBe("Location modifiée")
    expect(auditTitle("transaction.deleted", { commercialMode: "sale" })).toBe(
      "Vente supprimée"
    )
  })

  test("sans mode connu, le titre reste celui de la location ou vente", () => {
    expect(auditTitle("transaction.created")).toBe("Location ou vente ajoutée")
    expect(auditTitle("transaction.created", { commercialMode: "autre" })).toBe(
      "Location ou vente ajoutée"
    )
  })

  test("une action retirée du catalogue garde sa clé brute : la page ne casse pas", () => {
    expect(auditTitle("ghost.created")).toBe("ghost.created")
  })
})

describe("auditKindOf", () => {
  test("la forme de `data` de l'action ; `event` pour une action inconnue", () => {
    expect(auditKindOf("client.created")).toBe("created")
    expect(auditKindOf("client.updated")).toBe("updated")
    expect(auditKindOf("client.deleted")).toBe("deleted")
    expect(auditKindOf("client.restored")).toBe("restored")
    expect(auditKindOf("account.sign-in")).toBe("event")
    expect(auditKindOf("ghost.created")).toBe("event")
  })
})

describe("auditSummary", () => {
  test("une modification : les libellés des champs modifiés", () => {
    expect(
      auditSummary("property", "property.updated", ["name", "salePrice"])
    ).toBe("Nom, Prix de vente")
  })

  test("un champ retiré du catalogue garde sa clé", () => {
    expect(
      auditSummary("client", "client.updated", ["firstName", "vieux"])
    ).toBe("Prénom, vieux")
  })

  test("l'ajout d'une location ou vente : « Client : Prénom Nom » sous le titre", () => {
    expect(
      auditSummary("transaction", "transaction.created", null, "Malick Drake")
    ).toBe("Client : Malick Drake")
  })

  test("l'ajout d'un client : son nom seul, sans « Client : »", () => {
    expect(
      auditSummary("client", "client.created", ["firstName"], "Malick Drake")
    ).toBe("Malick Drake")
  })

  test("le client ne se lit qu'à l'ajout : une modification n'a que ses champs, une suppression rien", () => {
    expect(
      auditSummary(
        "transaction",
        "transaction.updated",
        ["status", "keyCount"],
        "Malick Drake"
      )
    ).toBe("Statut, Nombre de clés")
    expect(
      auditSummary("transaction", "transaction.deleted", null, "Malick Drake")
    ).toBeNull()
  })

  test("sans client, un ajout n'a pas de résumé", () => {
    expect(auditSummary("transaction", "transaction.created", null)).toBeNull()
    expect(
      auditSummary("transaction", "transaction.created", null, null)
    ).toBeNull()
  })

  test("le grade d'un employé : les deux noms, « Grade : Employé → Manageur »", () => {
    const context = { previousRole: "Employé", role: "Manageur" }
    expect(
      auditSummary("employee", "employee.updated", ["roleId"], null, context)
    ).toBe("Grade : Employé → Manageur")
    // Avec d'autres champs, le grade garde sa place dans l'ordre du catalogue.
    expect(
      auditSummary(
        "employee",
        "employee.updated",
        ["phone", "roleId"],
        null,
        context
      )
    ).toBe("Téléphone, Grade : Employé → Manageur")
  })

  test("un employé sans grade avant ou après : « Sans grade »", () => {
    expect(
      auditSummary("employee", "employee.updated", ["roleId"], null, {
        previousRole: null,
        role: "Manageur",
      })
    ).toBe("Grade : Sans grade → Manageur")
    expect(
      auditSummary("employee", "employee.updated", ["roleId"], null, {
        previousRole: "Employé",
        role: null,
      })
    ).toBe("Grade : Employé → Sans grade")
  })

  test("une ligne écrite avant que le contexte porte les noms n'a que le libellé du champ", () => {
    expect(auditSummary("employee", "employee.updated", ["roleId"])).toBe(
      "Grade"
    )
    expect(
      auditSummary("employee", "employee.updated", ["roleId"], null, {})
    ).toBe("Grade")
  })

  test("le contexte du grade ne se lit que pour un employé", () => {
    expect(
      auditSummary("client", "client.updated", ["firstName"], null, {
        previousRole: "Employé",
        role: "Manageur",
      })
    ).toBe("Prénom")
  })

  test("les autres actions n'ont pas de résumé", () => {
    expect(auditSummary("client", "client.created", ["firstName"])).toBeNull()
    expect(auditSummary("client", "client.deleted", null)).toBeNull()
    expect(auditSummary("client", "client.updated", [])).toBeNull()
    expect(auditSummary("client", "client.updated", null)).toBeNull()
  })
})

describe("auditCreatedClient", () => {
  const added = {
    resource: "transaction",
    action: "transaction.created",
    targetLabel: "Appart Orange 1",
  }

  test("l'ajout d'une location ou vente : le client de la saisie", () => {
    expect(auditCreatedClient({ ...added, inputClient: "Channel Coco" })).toBe(
      "Channel Coco"
    )
  })

  test("l'ajout d'un client : sa cible figée, « Prénom Nom »", () => {
    expect(
      auditCreatedClient({
        resource: "client",
        action: "client.created",
        targetLabel: "Channel Coco",
      })
    ).toBe("Channel Coco")
  })

  test("pas de client sans saisie, ni pour une modification, une suppression ou un autre événement", () => {
    expect(auditCreatedClient(added)).toBeNull()
    expect(
      auditCreatedClient({
        ...added,
        action: "transaction.updated",
        inputClient: "Channel Coco",
      })
    ).toBeNull()
    expect(
      auditCreatedClient({
        resource: "client",
        action: "client.deleted",
        targetLabel: "Channel Coco",
      })
    ).toBeNull()
    expect(
      auditCreatedClient({
        resource: "property",
        action: "property.created",
        targetLabel: "Appart Orange 1",
        inputClient: "Channel Coco",
      })
    ).toBeNull()
  })
})

describe("auditTargetLabel", () => {
  test("l'ajout d'une location ou vente : le bien de la saisie, même quand la cible figée était « Prénom Nom · Bien »", () => {
    expect(
      auditTargetLabel({
        resource: "transaction",
        action: "transaction.created",
        targetLabel: "Channel Coco · Appart Orange 1",
        inputProperty: "Appart Orange 1",
      })
    ).toBe("Appart Orange 1")
  })

  test("sans bien dans la saisie, ou pour toute autre action, la cible figée", () => {
    expect(
      auditTargetLabel({
        resource: "transaction",
        action: "transaction.created",
        targetLabel: "Channel Coco · Appart Orange 1",
      })
    ).toBe("Channel Coco · Appart Orange 1")
    expect(
      auditTargetLabel({
        resource: "transaction",
        action: "transaction.updated",
        targetLabel: "Channel Coco · Appart Orange 1",
        inputProperty: "Appart Orange 1",
      })
    ).toBe("Channel Coco · Appart Orange 1")
    expect(
      auditTargetLabel({
        resource: "client",
        action: "client.created",
        targetLabel: "Channel Coco",
      })
    ).toBe("Channel Coco")
  })
})

describe("auditReferenceLabel", () => {
  test("le libellé figé d'une référence de la saisie", () => {
    expect(
      auditReferenceLabel(
        { clientId: { id: "c1", label: "Channel Coco" } },
        "clientId"
      )
    ).toBe("Channel Coco")
  })

  test("null sans cette référence, ou si ce n'est pas une référence", () => {
    expect(auditReferenceLabel(undefined, "clientId")).toBeNull()
    expect(auditReferenceLabel({}, "clientId")).toBeNull()
    expect(auditReferenceLabel({ clientId: "c1" }, "clientId")).toBeNull()
  })
})

describe("auditFieldLabel", () => {
  test("le libellé du catalogue, ou la clé", () => {
    expect(auditFieldLabel("transaction", "keyCount")).toBe("Nombre de clés")
    expect(auditFieldLabel("transaction", "inconnu")).toBe("inconnu")
    expect(auditFieldLabel("ressource-inconnue", "name")).toBe("name")
  })
})

describe("auditChangeViews", () => {
  test("ancien / nouveau : le libellé du champ, sa nature, une énumération par son libellé", () => {
    const [name, status, price, type] = auditChangeViews("transaction", [
      { field: "keyNumber", from: "5049", to: "5050" },
      { field: "status", from: "ongoing", to: "terminated" },
      { field: "basePrice", from: 60, to: 70 },
      {
        field: "transactionTypeId",
        from: { id: "a", label: "Location LS" },
        to: { id: "b", label: "Location Nord" },
      },
    ])
    expect(name).toEqual({
      type: "value",
      field: "keyNumber",
      label: "Numéro de clé",
      nature: "text",
      from: "5049",
      to: "5050",
    })
    expect(status).toMatchObject({
      label: "Statut",
      nature: "enum",
      from: "En cours",
      to: "Résilié",
    })
    expect(price).toMatchObject({ nature: "money", from: 60, to: 70 })
    // Une référence garde son `{ id, label }` figé : la page affiche le nom.
    expect(type).toMatchObject({
      nature: "reference",
      from: { id: "a", label: "Location LS" },
      to: { id: "b", label: "Location Nord" },
    })
  })

  test("une valeur d'énumération inconnue garde son code", () => {
    const [change] = auditChangeViews("transaction", [
      { field: "status", from: "ongoing", to: "nouveau-statut" },
    ])
    expect(change).toMatchObject({ from: "En cours", to: "nouveau-statut" })
  })

  test("texte riche : l'ampleur et les blocs retirés et ajoutés", () => {
    const [change] = auditChangeViews("property", [
      {
        field: "description",
        chars: { from: 412, to: 538 },
        removed: ["Villa moderne."],
        added: ["Villa moderne de **320 m²**.", "## Équipements"],
      },
    ])
    expect(change).toEqual({
      type: "rich",
      field: "description",
      label: "Description",
      chars: { from: 412, to: 538 },
      removed: ["Villa moderne."],
      added: ["Villa moderne de **320 m²**.", "## Équipements"],
    })
  })

  test("liste : les éléments ajoutés et retirés, données brutes", () => {
    const [change] = auditChangeViews("property", [
      {
        field: "photos",
        added: [{ id: "m1", name: "salon-01.jpg" }],
        removed: [{ id: "m2", name: "facade-2019.jpg" }],
      },
    ])
    expect(change).toEqual({
      type: "list",
      field: "photos",
      label: "Photos",
      added: [{ id: "m1", name: "salon-01.jpg" }],
      removed: [{ id: "m2", name: "facade-2019.jpg" }],
    })
  })

  test("un champ retiré du catalogue s'affiche avec sa clé et la nature `unknown`", () => {
    const [change] = auditChangeViews("client", [
      { field: "ancien", from: 1, to: 2 },
    ])
    expect(change).toMatchObject({
      label: "ancien",
      nature: "unknown",
      from: 1,
      to: 2,
    })
  })

  test("sans changement : une liste vide", () => {
    expect(auditChangeViews("client", undefined)).toEqual([])
    expect(auditChangeViews("client", [])).toEqual([])
  })
})

describe("auditEntryViews", () => {
  test("les champs dans l'ordre du catalogue, quel que soit l'ordre stocké ; les champs inconnus à la fin", () => {
    const entries = auditEntryViews("client", {
      zzz: "reste",
      isDead: false,
      gender: "female",
      firstName: "Zoé",
    })
    expect(entries.map((entry) => entry.field)).toEqual([
      "firstName",
      "gender",
      "isDead",
      "zzz",
    ])
    expect(entries[1]).toEqual({
      field: "gender",
      label: "Genre",
      nature: "enum",
      value: "Femme",
    })
    expect(entries[3]).toMatchObject({ label: "zzz", nature: "unknown" })
  })

  test("rien : une liste vide", () => {
    expect(auditEntryViews("client", undefined)).toEqual([])
    expect(auditEntryViews("client", {})).toEqual([])
  })

  test("une ressource inconnue garde toutes ses clés brutes", () => {
    expect(auditEntryViews("ghost", { name: "Nord" })).toEqual([
      { field: "name", label: "name", nature: "unknown", value: "Nord" },
    ])
  })
})

describe("auditContext", () => {
  test("un objet est gardé, tout le reste est un contexte vide", () => {
    expect(auditContext({ commercialMode: "sale" })).toEqual({
      commercialMode: "sale",
    })
    expect(auditContext(null)).toEqual({})
    expect(auditContext(undefined)).toEqual({})
    expect(auditContext([1, 2])).toEqual({})
    expect(auditContext("texte")).toEqual({})
  })
})

describe("les permissions d'un rôle", () => {
  const items = [
    { id: "client:read", name: "client:read" },
    { id: "client:*", name: "client:*" },
    { id: "audit-log:read-all", name: "audit-log:read-all" },
  ]

  test("une modification : les éléments ajoutés et retirés portent le libellé de la page « Rôles »", () => {
    const [view] = auditChangeViews("role", [
      {
        field: "permissions",
        added: items.slice(0, 2),
        removed: items.slice(2),
      },
    ])
    expect(view).toEqual({
      type: "list",
      field: "permissions",
      label: "Permissions",
      added: [
        { id: "client:read", name: "Clients › Voir" },
        { id: "client:*", name: "Clients › Contrôle total" },
      ],
      removed: [
        { id: "audit-log:read-all", name: "Journal d'audit › Voir tout" },
      ],
    })
  })

  test("une saisie ou un instantané : la liste des permissions en libellés", () => {
    const [name, rank, permissions] = auditEntryViews("role", {
      name: "Agent",
      rank: 4,
      permissions: items.slice(0, 1),
    })
    expect(name).toMatchObject({ label: "Nom", value: "Agent" })
    expect(rank).toMatchObject({ label: "Rang", value: 4 })
    expect(permissions).toMatchObject({
      label: "Permissions",
      nature: "list",
      value: [{ id: "client:read", name: "Clients › Voir" }],
    })
  })

  test("une permission que le catalogue ne connaît plus garde sa clé", () => {
    const [view] = auditChangeViews("role", [
      {
        field: "permissions",
        added: [{ id: "ghost:fly", name: "ghost:fly" }],
        removed: [],
      },
    ])
    expect(view).toMatchObject({
      added: [{ id: "ghost:fly", name: "ghost › fly" }],
    })
  })

  test("les listes des autres ressources ne sont pas touchées", () => {
    const [view] = auditChangeViews("employee", [
      { field: "zoneIds", added: [{ id: "z1", name: "Nord" }], removed: [] },
    ])
    expect(view).toMatchObject({ added: [{ id: "z1", name: "Nord" }] })
  })

  test("le titre et le résumé d'une modification", () => {
    expect(auditTitle("role.updated")).toBe("Rôle modifié")
    expect(auditTitle("role.created")).toBe("Rôle ajouté")
    expect(auditTitle("role.deleted")).toBe("Rôle supprimé")
    expect(auditSummary("role", "role.updated", ["name", "permissions"])).toBe(
      "Nom, Permissions"
    )
  })
})

describe("un secteur (zone)", () => {
  test("le titre dit « secteur », le résumé nomme les champs modifiés", () => {
    expect(auditTitle("zone.created")).toBe("Secteur ajouté")
    expect(auditTitle("zone.updated")).toBe("Secteur modifié")
    expect(auditTitle("zone.deleted")).toBe("Secteur supprimé")
    expect(auditSummary("zone", "zone.updated", ["name", "description"])).toBe(
      "Nom, Description"
    )
  })

  test("l'ajout n'a pas de résumé : le nom du secteur est la cible", () => {
    expect(auditSummary("zone", "zone.created", null)).toBeNull()
  })
})

describe("une marge (transaction-type)", () => {
  test("le titre dit « marge », le résumé nomme les champs modifiés", () => {
    expect(auditTitle("transaction-type.created")).toBe("Marge ajoutée")
    expect(auditTitle("transaction-type.updated")).toBe("Marge modifiée")
    expect(auditTitle("transaction-type.deleted")).toBe("Marge supprimée")
    expect(
      auditSummary("transaction-type", "transaction-type.updated", [
        "value",
        "zoneId",
      ])
    ).toBe("Pourcentage, Secteur")
  })

  test("le sens et le mode se lisent par leur libellé, le pourcentage garde sa nature", () => {
    const views = auditChangeViews("transaction-type", [
      { field: "operator", from: "increase", to: "decrease" },
      { field: "commercialMode", from: "rental", to: "sale" },
      { field: "value", from: 20, to: 25 },
    ])
    expect(views).toMatchObject([
      { label: "Sens", from: "Augmentation", to: "Réduction" },
      { label: "Mode de commercialisation", from: "Location", to: "Vente" },
      { label: "Pourcentage", nature: "percent", from: 20, to: 25 },
    ])
  })
})

describe("une taxe (tax)", () => {
  test("le titre dit « taxe », le résumé nomme les champs modifiés", () => {
    expect(auditTitle("tax.created")).toBe("Taxe ajoutée")
    expect(auditTitle("tax.updated")).toBe("Taxe modifiée")
    expect(auditTitle("tax.deleted")).toBe("Taxe supprimée")
    expect(auditSummary("tax", "tax.updated", ["rate"])).toBe("Taux")
    expect(auditSummary("tax", "tax.updated", ["type", "amount", "rate"])).toBe(
      "Type, Montant, Taux"
    )
  })

  test("le type se lit par son libellé, le montant et le taux gardent leur nature", () => {
    const views = auditChangeViews("tax", [
      { field: "type", from: "percent", to: "fixed" },
      { field: "amount", from: null, to: 500 },
      { field: "rate", from: 7, to: null },
    ])
    expect(views).toMatchObject([
      { label: "Type", from: "Pourcentage", to: "Fixe" },
      { label: "Montant", nature: "money", from: null, to: 500 },
      { label: "Taux", nature: "percent", from: 7, to: null },
    ])
  })
})

describe("un décorateur (decorator)", () => {
  test("le titre dit « décorateur », le résumé nomme les champs modifiés", () => {
    expect(auditTitle("decorator.created")).toBe("Décorateur ajouté")
    expect(auditTitle("decorator.updated")).toBe("Décorateur modifié")
    expect(auditTitle("decorator.deleted")).toBe("Décorateur supprimé")
    expect(
      auditSummary("decorator", "decorator.updated", ["email", "photoId"])
    ).toBe("Adresse e-mail, Photo")
  })

  test("la photo est une liste : éléments ajoutés et retirés", () => {
    const [view] = auditChangeViews("decorator", [
      {
        field: "photoId",
        added: [{ id: "m2", name: "nouvelle.webp" }],
        removed: [{ id: "m1", name: "ancienne.webp" }],
      },
    ])
    expect(view).toMatchObject({
      type: "list",
      label: "Photo",
      added: [{ id: "m2", name: "nouvelle.webp" }],
      removed: [{ id: "m1", name: "ancienne.webp" }],
    })
  })
})

describe("la galerie (gallery)", () => {
  test("le titre, et le résumé qui nomme les champs modifiés", () => {
    expect(auditTitle("gallery.updated")).toBe("Galerie modifiée")
    expect(
      auditSummary("gallery", "gallery.updated", [
        "properties",
        "propertyOrder",
      ])
    ).toBe("Biens, Ordre des biens")
  })

  test("l'ordre est une valeur structurée, les biens une liste", () => {
    const views = auditChangeViews("gallery", [
      {
        field: "categoryOrder",
        from: ["Villas", "Lofts"],
        to: ["Lofts", "Villas"],
      },
      {
        field: "properties",
        added: [{ id: "villas:a", name: "Villas › Bien a" }],
        removed: [],
      },
    ])
    expect(views).toMatchObject([
      {
        type: "value",
        label: "Ordre des catégories",
        nature: "json",
        from: ["Villas", "Lofts"],
        to: ["Lofts", "Villas"],
      },
      { type: "list", label: "Biens", added: [{ name: "Villas › Bien a" }] },
    ])
  })
})

describe("les biens d'exception (featured-property)", () => {
  test("le titre, et le résumé qui nomme les champs modifiés", () => {
    expect(auditTitle("featured-property.updated")).toBe(
      "Biens d'exception modifiés"
    )
    expect(
      auditSummary("featured-property", "featured-property.updated", [
        "properties",
        "mainProperty",
      ])
    ).toBe("Biens, Grande carte")
  })

  test("la grande carte est une référence, l'ordre une valeur structurée", () => {
    const views = auditChangeViews("featured-property", [
      { field: "order", from: ["A", "B"], to: ["B", "A"] },
      {
        field: "mainProperty",
        from: { id: "a", label: "A" },
        to: { id: "b", label: "B" },
      },
    ])
    expect(views).toMatchObject([
      { label: "Ordre", nature: "json", from: ["A", "B"], to: ["B", "A"] },
      {
        label: "Grande carte",
        nature: "reference",
        from: { label: "A" },
        to: { label: "B" },
      },
    ])
  })
})
