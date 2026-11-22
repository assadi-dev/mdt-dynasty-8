import { AUDIT_LOG } from "@/constants/audit-log"
import { APP_PAGES } from "@/core/page-and-routes"
import { formatAmount } from "@/lib/audit-log-format"
import { formatTime } from "@/lib/date-format"

// « 20-11-2026 » (le format de la maquette du journal, avec des tirets).
export const formatLogDate = (date: Date) =>
  date
    .toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    })
    .replaceAll("/", "-")

// « 20-11-2026 à 09:58 »
export const formatLogDateTime = (date: Date) =>
  `${formatLogDate(date)} à ${formatTime(date)}`

// La fiche que la cible d'une ligne désigne, quand l'app en a une : un client, un bien (son éditeur). Une transaction ou un
// compte n'ont pas de fiche à part, et une fiche supprimée est archivée (`restorable` : la page ne propose pas le lien).
export function targetHref(resource: string, id: string | null) {
  if (!id) return null
  if (resource === "client") return APP_PAGES.client(id).path
  if (resource === "property") return APP_PAGES.propertyEditor(id).path
  return null
}

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}/

// Une valeur du journal, mise en forme selon la nature de son champ : l'énumération arrive déjà en libellé (le service la lit dans le
// catalogue), une référence est `{ id, label }` figée, un montant s'écrit en dollars, une date en jj-mm-aaaa. Une valeur absente est
// « — » : le journal ne fait pas la différence entre un champ vidé et jamais rempli.
export function formatAuditValue(nature: string, value: unknown): string {
  if (value === null || value === undefined || value === "") {
    return AUDIT_LOG.detail.empty
  }
  if (typeof value === "boolean") {
    return value ? AUDIT_LOG.detail.yes : AUDIT_LOG.detail.no
  }
  if (nature === "money" && typeof value === "number") {
    return formatAmount(value)
  }
  if (nature === "percent" && typeof value === "number") {
    return `${value} %`
  }
  if (nature === "date" && typeof value === "string" && DATE_ONLY.test(value)) {
    const date = new Date(value)
    if (!Number.isNaN(date.getTime())) return formatLogDate(date)
  }
  // Une liste (les photos d'un bien) : les noms de ses éléments.
  if (Array.isArray(value)) {
    return value.length > 0
      ? value.map((item) => formatAuditValue(nature, item)).join(", ")
      : AUDIT_LOG.detail.empty
  }
  if (typeof value === "object") {
    const { label, name, id } = value as Record<string, unknown>
    const named = label ?? name ?? id
    return typeof named === "string" && named ? named : JSON.stringify(value)
  }
  return String(value)
}

// Le nombre de caractères d'un texte riche : « 538 caractères ».
export const formatCharCount = (count: number) =>
  `${count} ${AUDIT_LOG.detail.chars}`

// L'ampleur d'une modification de texte riche : « 412 → 538 caractères ».
export const formatChars = (chars: { from: number; to: number }) =>
  `${chars.from} → ${formatCharCount(chars.to)}`

// Les signes du Markdown (titres, emphase, listes, citations) et les espaces : ce qui reste est le texte lu.
const stripMarkdown = (blocks: string[]) =>
  blocks.join("").replace(/[#*_>`\-\s]/g, "")

// Un texte riche dont seuls les signes du Markdown ont changé (même texte lu, mise en forme différente) : la fenêtre le dit plutôt que
// de montrer deux blocs qui se ressemblent.
export const isFormatOnlyChange = (removed: string[], added: string[]) =>
  removed.length > 0 &&
  added.length > 0 &&
  stripMarkdown(removed) === stripMarkdown(added)
