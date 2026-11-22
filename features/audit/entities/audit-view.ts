import { actionLabel, pageLabel } from "@/constants/permissions"
import type { AuditChangeJson, AuditValueJson } from "@/db/schemas"
import {
  resourceOf,
  type Permission,
} from "@/features/roles/entities/permissions"

import {
  AUDIT_ACTION_CATALOG,
  AUDIT_ACTION_TITLES,
  AUDIT_FIELDS,
  AUDIT_RESOURCES,
  AUDIT_TRANSACTION_TITLES,
  type AuditAction,
  type AuditFieldDef,
  type AuditKind,
  type AuditResource,
} from "./audit-catalog"

// Les fonctions pures qui font **la vue** d'une ligne du journal : ce que la liste et la fenêtre de détail affichent, calculé à la
// lecture depuis `action` et `data` (rien n'est stocké : une reformulation du catalogue vaut aussi pour l'historique). Une clé
// inconnue (une action ou un champ retirés du catalogue, une version de `data` plus récente) s'affiche avec sa clé brute : le
// journal ne fait jamais échouer une page. Cf. `decisions/historique-des-actions.md`, « Lecture ».

const isAction = (action: string): action is AuditAction =>
  Object.hasOwn(AUDIT_ACTION_CATALOG, action)

const isResource = (resource: string): resource is AuditResource =>
  (AUDIT_RESOURCES as readonly string[]).includes(resource)

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)

// La forme de `data` de l'action (`event`, `created`…) ; `event` quand l'action n'est plus au catalogue.
export function auditKindOf(action: string): AuditKind {
  return isAction(action) ? AUDIT_ACTION_CATALOG[action].kind : "event"
}

// Le titre : « Client modifié », « Vente ajoutée » (une transaction dit son mode, lu dans `context.commercialMode`). Une action
// inconnue garde sa clé.
export function auditTitle(
  action: string,
  context?: Record<string, unknown> | null
) {
  if (!isAction(action)) return action
  const mode = context?.commercialMode
  if (mode === "sale" || mode === "rental") {
    const title = AUDIT_TRANSACTION_TITLES[mode][action]
    if (title) return title
  }
  return AUDIT_ACTION_TITLES[action]
}

function fieldDef(resource: string, field: string): AuditFieldDef | null {
  if (!isResource(resource)) return null
  return Object.hasOwn(AUDIT_FIELDS[resource], field)
    ? AUDIT_FIELDS[resource][field]
    : null
}

// Le libellé d'un champ, pris dans le catalogue ; un champ inconnu garde sa clé.
export const auditFieldLabel = (resource: string, field: string) =>
  fieldDef(resource, field)?.label ?? field

// Ce que la vue lit d'une ligne pour un ajout : la cible figée et, à l'ajout d'une transaction, le client et le bien de sa saisie
// (`input.clientId.label`, `input.propertyId.label` : des références `{ id, label }` figées à l'écriture).
type CreationSource = {
  resource: string
  action: string
  targetLabel: string | null
  inputClient?: string | null
  inputProperty?: string | null
}

// Le libellé figé d'une référence de la saisie (`{ id, label }`), `null` sans cette référence : le détail d'une ligne en tire le client
// et le bien, que la liste lit directement en SQL.
export function auditReferenceLabel(
  values: Record<string, unknown> | undefined,
  field: string
): string | null {
  const reference = values?.[field]
  return isRecord(reference) && typeof reference.label === "string"
    ? reference.label
    : null
}

// Le client d'un **ajout**, « Prénom Nom » : pour un client, sa cible figée ; pour une location ou vente, le client de la saisie. Lu
// dans `data` à la lecture : les lignes écrites avant ce choix en profitent aussi. Aucun autre événement n'a de client.
export function auditCreatedClient(row: CreationSource): string | null {
  if (auditKindOf(row.action) !== "created") return null
  if (row.resource === "client") return row.targetLabel || null
  if (row.resource === "transaction") return row.inputClient || null
  return null
}

// La cible à afficher. À l'ajout d'une location ou vente, c'est le **bien** (« Vente ajoutée — Villa Vespucci Beach », le client est
// dessous) : les lignes écrites avant ce choix avaient « Prénom Nom · Bien » pour cible, le bien se lit alors dans la saisie. Sans bien
// dans la saisie, ou pour toute autre action, la cible figée telle quelle.
export function auditTargetLabel(row: CreationSource): string | null {
  if (
    row.resource === "transaction" &&
    auditKindOf(row.action) === "created" &&
    row.inputProperty
  ) {
    return row.inputProperty
  }
  return row.targetLabel
}

// Le résumé, sous le titre de la ligne : pour l'**ajout** d'une location ou vente, « Client : Malick Drake » (`client`, de
// `auditCreatedClient` : le préfixe distingue le client du bien) ; pour l'ajout d'un client, son nom seul, « Malick Drake » (« Client : »
// n'apprendrait rien) ; pour une modification, les libellés des champs modifiés (« Nom, Prix de vente »), et pour le grade d'un employé
// les deux noms (« Grade : Employé → Manageur », lus dans `context.previousRole` et `context.role`). Les autres actions n'en ont pas :
// leur titre et leur cible suffisent.
export function auditSummary(
  resource: string,
  action: string,
  changedFields: string[] | null,
  client: string | null = null,
  context: Record<string, unknown> | null = null
) {
  const kind = auditKindOf(action)
  if (kind === "created" && client) {
    return resource === "client" ? client : `Client : ${client}`
  }
  if (kind !== "updated" || !changedFields?.length) return null
  return changedFields
    .map((field) =>
      resource === "employee" && field === "roleId"
        ? gradeSummary(field, context)
        : auditFieldLabel(resource, field)
    )
    .join(", ")
}

// « Grade : Employé → Manageur » ; un employé sans grade avant ou après : « Sans grade ». Une ligne écrite avant que le contexte porte les
// noms n'a que le libellé du champ (« Grade »).
function gradeSummary(field: string, context: Record<string, unknown> | null) {
  const label = auditFieldLabel("employee", field)
  if (!context || !("role" in context) || !("previousRole" in context)) {
    return label
  }
  const name = (value: unknown) =>
    typeof value === "string" && value ? value : "Sans grade"
  return `${label} : ${name(context.previousRole)} → ${name(context.role)}`
}

// La valeur d'une énumération se lit par son libellé (« Résilié », pas `terminated`) ; les autres natures gardent leur valeur : la page
// les met en forme (un montant en dollars, une date, une référence `{ id, label }`).
function displayValue(def: AuditFieldDef | null, value: AuditValueJson) {
  if (def?.nature === "enum" && typeof value === "string") {
    return def.options?.[value] ?? value
  }
  return value
}

export type AuditItemView = { id: string; name: string }

// Les permissions d'un rôle sont écrites par leur clé (`client:read`, `client:*`) : la vue en fait ce que la page « Rôles & permissions »
// affiche, « Clients › Voir » (« Clients › Contrôle total »), à la lecture : une reformulation des libellés vaut aussi pour l'historique.
function isPermissionList(resource: string, field: string) {
  return resource === "role" && field === "permissions"
}

function permissionName(item: AuditItemView): AuditItemView {
  const permission = item.id as Permission
  return {
    id: item.id,
    name: `${pageLabel(resourceOf(permission))} › ${actionLabel(permission)}`,
  }
}

function itemViews(resource: string, field: string, items: AuditItemView[]) {
  return isPermissionList(resource, field) ? items.map(permissionName) : items
}

// Une propriété modifiée, sous l'une de ses trois formes. `nature` dit à la page comment mettre la valeur en forme ; `unknown` : un
// champ que le catalogue ne connaît plus.
export type AuditChangeView =
  | {
      type: "value"
      field: string
      label: string
      nature: AuditFieldDef["nature"] | "unknown"
      from: AuditValueJson
      to: AuditValueJson
    }
  | {
      type: "rich"
      field: string
      label: string
      chars: { from: number; to: number }
      removed: string[]
      added: string[]
    }
  | {
      type: "list"
      field: string
      label: string
      added: AuditItemView[]
      removed: AuditItemView[]
    }

export function auditChangeViews(
  resource: string,
  changes: AuditChangeJson[] | undefined
): AuditChangeView[] {
  return (changes ?? []).map((change) => {
    const field = change.field
    const def = fieldDef(resource, field)
    const label = def?.label ?? field
    if ("chars" in change) {
      return {
        type: "rich" as const,
        field,
        label,
        chars: change.chars,
        removed: change.removed,
        added: change.added,
      }
    }
    if ("added" in change) {
      return {
        type: "list" as const,
        field,
        label,
        added: itemViews(resource, field, change.added),
        removed: itemViews(resource, field, change.removed),
      }
    }
    return {
      type: "value" as const,
      field,
      label,
      nature: def?.nature ?? "unknown",
      from: displayValue(def, change.from),
      to: displayValue(def, change.to),
    }
  })
}

// Un champ saisi à la création, ou gardé dans l'instantané d'une suppression : son libellé et sa valeur.
// La valeur d'un champ saisi ou figé : l'énumération en libellé, la liste de permissions d'un rôle en libellés lisibles.
function entryValue(
  resource: string,
  field: string,
  def: AuditFieldDef | null,
  value: AuditValueJson
) {
  if (isPermissionList(resource, field) && Array.isArray(value)) {
    return itemViews(
      resource,
      field,
      value as AuditItemView[]
    ) as AuditValueJson
  }
  return displayValue(def, value)
}

export type AuditEntryView = {
  field: string
  label: string
  nature: AuditFieldDef["nature"] | "unknown"
  value: AuditValueJson
}

// Les champs d'une saisie ou d'un instantané, dans l'ordre du catalogue ; les champs que le catalogue ne connaît plus suivent, avec
// leur clé brute.
export function auditEntryViews(
  resource: string,
  values: Record<string, AuditValueJson> | undefined
): AuditEntryView[] {
  if (!values) return []
  const known = isResource(resource) ? Object.keys(AUDIT_FIELDS[resource]) : []
  const ordered = [
    ...known.filter((field) => Object.hasOwn(values, field)),
    ...Object.keys(values).filter((field) => !known.includes(field)),
  ]
  return ordered.map((field) => {
    const def = fieldDef(resource, field)
    return {
      field,
      label: def?.label ?? field,
      nature: def?.nature ?? "unknown",
      value: entryValue(resource, field, def, values[field]),
    }
  })
}

// Le contexte d'une ligne (mode d'une transaction, `temporary` d'un mot de passe généré…) : un objet, ou rien.
export function auditContext(value: unknown): Record<string, AuditValueJson> {
  return isRecord(value) ? (value as Record<string, AuditValueJson>) : {}
}
