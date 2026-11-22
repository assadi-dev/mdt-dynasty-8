import type {
  AuditChangeJson,
  AuditItemJson,
  AuditReferenceJson,
  AuditValueJson,
} from "@/db/schemas"
import { markdownToPlainText } from "@/lib/tiptap"

import {
  AUDIT_FIELDS,
  type AuditFieldDef,
  type AuditResource,
} from "./audit-catalog"

// Les fonctions pures qui préparent le `data` d'une ligne : la saisie (`auditValues`), et ce qui a changé (`auditChanges`).
// Elles ne lisent que les champs du catalogue (`AUDIT_FIELDS`), jamais le reste de l'objet reçu. Cf. `decisions/historique-des-actions.md`.

// Un objet de la feature : une ligne, un DTO. Les valeurs sont celles du catalogue : une référence est `{ id, label }`, une
// liste des `{ id, name }`, un texte riche son Markdown.
export type AuditSource = Record<string, unknown>

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)

// Le Markdown d'un texte riche : sauts de ligne unifiés, bords retirés ; vide = `null`. L'appelant donne le Markdown **canonique**
// (celui que `docToMarkdown(markdownToDoc(…))` rend), pour qu'enregistrer sans rien changer ne fasse pas de faux changement.
function normalizeMarkdown(raw: unknown) {
  if (typeof raw !== "string") return null
  return raw.replace(/\r\n?/g, "\n").trim() || null
}

function normalizeReference(raw: unknown): AuditReferenceJson | null {
  if (!isRecord(raw) || typeof raw.id !== "string" || raw.id === "") return null
  const label = typeof raw.label === "string" ? raw.label.trim() : ""
  return { id: raw.id, label: label || raw.id }
}

// Les éléments d'une liste, sans doublon d'identifiant. L'ordre n'est pas une modification : seul ce qui entre ou sort compte.
function normalizeItems(raw: unknown): AuditItemJson[] {
  if (!Array.isArray(raw)) return []
  const items = new Map<string, AuditItemJson>()
  for (const entry of raw) {
    if (!isRecord(entry) || typeof entry.id !== "string" || entry.id === "") {
      continue
    }
    const name = typeof entry.name === "string" ? entry.name.trim() : ""
    if (!items.has(entry.id))
      items.set(entry.id, { id: entry.id, name: name || entry.id })
  }
  return [...items.values()]
}

// Une valeur JSON stable (clés triées) : deux valeurs structurées égales s'écrivent pareil, quel que soit l'ordre des clés.
function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`
  if (isRecord(value)) {
    return `{${Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`)
      .join(",")}}`
  }
  return JSON.stringify(value) ?? "null"
}

// La valeur d'un champ, ramenée à ce que le journal stocke : `null` quand il n'y a rien (texte vide, nombre absent, référence
// inconnue), pour qu'un champ vide et un champ absent soient la même chose.
function normalizeValue(def: AuditFieldDef, raw: unknown): AuditValueJson {
  switch (def.nature) {
    case "text":
    case "enum":
    case "date": {
      if (raw instanceof Date) return raw.toISOString()
      return typeof raw === "string" ? raw.trim() || null : null
    }
    case "number":
    case "money":
    case "percent":
      return typeof raw === "number" && Number.isFinite(raw) ? raw : null
    case "boolean":
      return typeof raw === "boolean" ? raw : null
    case "reference":
      return normalizeReference(raw)
    case "rich":
      return normalizeMarkdown(raw)
    case "list":
      return normalizeItems(raw)
    case "json":
      return raw === undefined
        ? null
        : (JSON.parse(stableStringify(raw)) as AuditValueJson)
  }
}

function sameValue(def: AuditFieldDef, a: AuditValueJson, b: AuditValueJson) {
  if (def.nature === "reference") {
    return (
      ((a as AuditReferenceJson | null)?.id ?? null) ===
      ((b as AuditReferenceJson | null)?.id ?? null)
    )
  }
  if (def.nature === "list") {
    const ids = (value: AuditValueJson) =>
      new Set((value as AuditItemJson[]).map((item) => item.id))
    const [left, right] = [ids(a), ids(b)]
    return left.size === right.size && [...left].every((id) => right.has(id))
  }
  return stableStringify(a) === stableStringify(b)
}

const HEADING = /^#{1,6}\s/
const LIST_ITEM = /^\s*(?:[-*+]|\d+[.)])\s/

// Les blocs d'un Markdown : un paragraphe, un titre, ou un élément de liste (avec ses lignes de suite). Une ligne vide sépare les
// paragraphes. Les blocs gardent leur Markdown (`**gras**`, `## Titre`, `- élément`) : un changement de mise en forme reste visible.
export function markdownBlocks(markdown: string): string[] {
  const blocks: string[] = []
  let current: string[] = []
  const flush = () => {
    if (current.length > 0) blocks.push(current.join("\n"))
    current = []
  }
  for (const line of markdown.replace(/\r\n?/g, "\n").split("\n")) {
    if (line.trim() === "") flush()
    else if (HEADING.test(line)) {
      flush()
      blocks.push(line.trim())
    } else if (LIST_ITEM.test(line)) {
      flush()
      current.push(line.trimEnd())
    } else current.push(line.trimEnd())
  }
  flush()
  return blocks
}

// Les blocs retirés et ajoutés entre deux listes de blocs, dans l'ordre du texte (plus longue sous-suite commune). Les blocs du
// début et de la fin qui n'ont pas changé sont écartés d'abord : le cas courant (une retouche) ne coûte presque rien.
export function diffBlocks(before: string[], after: string[]) {
  let start = 0
  while (
    start < before.length &&
    start < after.length &&
    before[start] === after[start]
  ) {
    start++
  }
  let endBefore = before.length
  let endAfter = after.length
  while (
    endBefore > start &&
    endAfter > start &&
    before[endBefore - 1] === after[endAfter - 1]
  ) {
    endBefore--
    endAfter--
  }
  const a = before.slice(start, endBefore)
  const b = after.slice(start, endAfter)

  const lcs = Array.from(
    { length: a.length + 1 },
    () => new Uint32Array(b.length + 1)
  )
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      lcs[i][j] =
        a[i] === b[j]
          ? lcs[i + 1][j + 1] + 1
          : Math.max(lcs[i + 1][j], lcs[i][j + 1])
    }
  }

  const removed: string[] = []
  const added: string[] = []
  let i = 0
  let j = 0
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++
      j++
    } else if (lcs[i + 1][j] >= lcs[i][j + 1]) removed.push(a[i++])
    else added.push(b[j++])
  }
  removed.push(...a.slice(i))
  added.push(...b.slice(j))
  return { removed, added }
}

// Le nombre de caractères du texte lu, sans la syntaxe Markdown : le compteur du formulaire de la description.
const charsOf = (markdown: string | null) =>
  markdown ? markdownToPlainText(markdown).length : 0

// Ce qui a changé entre `before` et `after`, champ par champ, dans l'ordre du catalogue. Seuls les champs que `after` porte sont
// comparés (une modification partielle ne parle que de ses champs) ; un champ qui ne change pas n'y est pas. Vide quand rien n'a
// changé : l'appelant n'écrit alors aucune ligne.
export function auditChanges(
  resource: AuditResource,
  before: AuditSource,
  after: AuditSource
): AuditChangeJson[] {
  const changes: AuditChangeJson[] = []
  for (const [field, def] of Object.entries(AUDIT_FIELDS[resource])) {
    if (!Object.hasOwn(after, field) || after[field] === undefined) continue
    const from = normalizeValue(def, before[field])
    const to = normalizeValue(def, after[field])
    if (sameValue(def, from, to)) continue

    if (def.nature === "rich") {
      const { removed, added } = diffBlocks(
        markdownBlocks((from as string | null) ?? ""),
        markdownBlocks((to as string | null) ?? "")
      )
      // Des blocs identiques écrits autrement (lignes vides en plus) ne sont pas un changement.
      if (removed.length === 0 && added.length === 0) continue
      changes.push({
        field,
        chars: {
          from: charsOf(from as string | null),
          to: charsOf(to as string | null),
        },
        removed,
        added,
      })
    } else if (def.nature === "list") {
      const fromItems = from as AuditItemJson[]
      const toItems = to as AuditItemJson[]
      const fromIds = new Set(fromItems.map((item) => item.id))
      const toIds = new Set(toItems.map((item) => item.id))
      changes.push({
        field,
        added: toItems.filter((item) => !fromIds.has(item.id)),
        removed: fromItems.filter((item) => !toIds.has(item.id)),
      })
    } else changes.push({ field, from, to })
  }
  return changes
}

// La saisie d'une création, ou l'instantané d'une suppression : les champs du catalogue que `source` porte et qui ne sont pas
// vides (un champ vide n'est pas une saisie). Un texte riche est son Markdown en entier.
export function auditValues(
  resource: AuditResource,
  source: AuditSource
): Record<string, AuditValueJson> {
  const values: Record<string, AuditValueJson> = {}
  for (const [field, def] of Object.entries(AUDIT_FIELDS[resource])) {
    if (!Object.hasOwn(source, field) || source[field] === undefined) continue
    const value = normalizeValue(def, source[field])
    if (value === null || (Array.isArray(value) && value.length === 0)) continue
    values[field] = value
  }
  return values
}
