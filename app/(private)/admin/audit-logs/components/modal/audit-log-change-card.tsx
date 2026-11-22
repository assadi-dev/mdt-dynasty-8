import { AUDIT_LOG } from "@/constants/audit-log"
import type { AuditLogDetail } from "@/features/audit/dto/schema"
import { cn } from "@/lib/utils"

import {
  formatAuditValue,
  formatChars,
  isFormatOnlyChange,
} from "../../services/audit-logs.utils"

type Change = AuditLogDetail["changes"][number]

const CARD =
  "flex flex-col gap-2 rounded-xl border border-lux-cream/12 bg-lux-surface-2 p-3"

// Le libellé du champ à gauche ; à droite, l'ampleur ou la nature de la valeur.
function CardHeader({
  label,
  aside,
}: {
  label: string
  aside?: React.ReactNode
}) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <span className="text-[13px] font-semibold text-lux-cream">{label}</span>
      {aside ? (
        <span className="text-[11.5px] text-lux-text-soft tabular-nums">
          {aside}
        </span>
      ) : null}
    </div>
  )
}

// Un bloc de Markdown retiré (`−`, fond rouge) ou ajouté (`+`, fond or) : le texte tel qu'il est stocké, signes compris
// (`**`, `##`, `-`), sans rendu : un changement de mise en forme reste visible.
function BlockLine({ sign, children }: { sign: "-" | "+"; children: string }) {
  const removed = sign === "-"
  return (
    <p
      className={cn(
        "flex gap-2 rounded-md px-2 py-1.5 text-[12.5px] break-words whitespace-pre-wrap text-lux-text-soft",
        removed ? "bg-lux-alert/8" : "bg-lux-gold/12"
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "w-3 shrink-0 font-semibold",
          removed ? "text-lux-alert-soft" : "text-lux-gold"
        )}
      >
        {removed ? "−" : "+"}
      </span>
      <span className="sr-only">
        {removed ? AUDIT_LOG.detail.removed : AUDIT_LOG.detail.added}
      </span>
      <span className="min-w-0">{children}</span>
    </p>
  )
}

// « 3 ajoutées · 1 retirée »
const listSummary = (added: number, removed: number) =>
  [
    added > 0
      ? `${added} ${AUDIT_LOG.detail.listSummary.added[added > 1 ? "many" : "one"]}`
      : null,
    removed > 0
      ? `${removed} ${AUDIT_LOG.detail.listSummary.removed[removed > 1 ? "many" : "one"]}`
      : null,
  ]
    .filter(Boolean)
    .join(" · ")

// Une propriété modifiée, sous l'une de ses trois formes : ancienne valeur (rouge, barrée) puis nouvelle (or doux), blocs de Markdown
// retirés et ajoutés d'un texte riche (la description d'un bien), éléments ajoutés et retirés d'une liste (photos : données brutes).
export function AuditLogChangeCard({ change }: { change: Change }) {
  if (change.type === "rich") {
    return (
      <div className={CARD}>
        <CardHeader label={change.label} aside={formatChars(change.chars)} />
        {isFormatOnlyChange(change.removed, change.added) ? (
          <p className="text-[12px] text-lux-muted">
            {AUDIT_LOG.detail.richFormatOnly}
          </p>
        ) : null}
        <div className="flex flex-col gap-1">
          {change.removed.map((block, index) => (
            <BlockLine key={`removed-${index}`} sign="-">
              {block}
            </BlockLine>
          ))}
          {change.added.map((block, index) => (
            <BlockLine key={`added-${index}`} sign="+">
              {block}
            </BlockLine>
          ))}
        </div>
      </div>
    )
  }

  if (change.type === "list") {
    return (
      <div className={CARD}>
        <CardHeader
          label={change.label}
          aside={listSummary(change.added.length, change.removed.length)}
        />
        <div className="flex flex-col gap-1">
          {change.removed.map((item) => (
            <BlockLine key={`removed-${item.id}`} sign="-">
              {item.name}
            </BlockLine>
          ))}
          {change.added.map((item) => (
            <BlockLine key={`added-${item.id}`} sign="+">
              {item.name}
            </BlockLine>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className={CARD}>
      <CardHeader label={change.label} />
      <div className="flex flex-wrap items-center gap-2 text-[12.5px]">
        <span className="rounded-md bg-lux-alert/8 px-2 py-1 break-words text-lux-alert-soft line-through">
          {formatAuditValue(change.nature, change.from)}
        </span>
        <span aria-hidden="true" className="text-lux-muted">
          →
        </span>
        <span className="rounded-md bg-lux-gold/12 px-2 py-1 break-words text-lux-gold-soft">
          {formatAuditValue(change.nature, change.to)}
        </span>
      </div>
    </div>
  )
}
