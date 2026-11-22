import { AUDIT_LOG } from "@/constants/audit-log"
import type { AuditLogDetail } from "@/features/audit/dto/schema"
import { isDeletion } from "@/components/shared/AuditLog/audit-log-meta"

import {
  formatAuditValue,
  formatCharCount,
  formatLogDateTime,
} from "../../services/audit-logs.utils"
import { AuditLogChangeCard } from "./audit-log-change-card"

type Entry = AuditLogDetail["input"][number]

// Un titre de section (« Modifications · 3 »).
function Section({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <section className="flex flex-col gap-2" aria-label={title}>
      <h3 className="text-[11px] font-semibold tracking-widest text-lux-text-dim uppercase">
        {title}
      </h3>
      {children}
    </section>
  )
}

// La saisie d'une création ou l'instantané d'une suppression : une ligne libellé / valeur par champ, dans l'ordre du catalogue. Un
// texte riche (la description d'un bien) s'affiche en entier, en Markdown tel qu'il est stocké, avec son nombre de caractères.
function EntryList({ entries }: { entries: Entry[] }) {
  return (
    <dl className="flex flex-col divide-y divide-lux-cream/8 rounded-xl border border-lux-cream/12 bg-lux-surface-2 px-3">
      {entries.map((entry) => {
        const rich = entry.nature === "rich" && typeof entry.value === "string"
        return (
          <div key={entry.field} className="flex flex-col gap-1 py-2.5">
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-[12px] text-lux-text-soft">{entry.label}</dt>
              {rich ? (
                <span className="text-[11.5px] text-lux-text-soft tabular-nums">
                  {formatCharCount((entry.value as string).length)}
                </span>
              ) : null}
            </div>
            <dd
              className={
                rich
                  ? "text-[12.5px] break-words whitespace-pre-wrap text-lux-cream"
                  : "text-[13px] break-words text-lux-cream"
              }
            >
              {formatAuditValue(entry.nature, entry.value)}
            </dd>
          </div>
        )
      })}
    </dl>
  )
}

// Une valeur du contexte, en clair : le mode d'une transaction par son libellé, les dates d'une suspension en jj-mm-aaaa à hh:mm (la fin
// absente : « Sans fin »), le reste tel quel.
function formatContextValue(key: string, value: unknown) {
  if (key === "commercialMode" && typeof value === "string") {
    return AUDIT_LOG.detail.commercialMode[value] ?? value
  }
  if (key === "linkScope" && typeof value === "string") {
    return AUDIT_LOG.detail.linkScope[value] ?? value
  }
  if (key === "startedAt" || key === "endedAt") {
    if (value === null) return AUDIT_LOG.detail.noEnd
    const date = typeof value === "string" ? new Date(value) : null
    if (date && !Number.isNaN(date.getTime())) return formatLogDateTime(date)
  }
  return formatAuditValue("json", value)
}

// Le contexte d'une ligne : ce que la feature a écrit à côté du changement (le mode d'une transaction, un mot de passe temporaire).
function ContextList({ context }: { context: AuditLogDetail["context"] }) {
  const entries = Object.entries(context)
  return (
    <dl className="flex flex-col divide-y divide-lux-cream/8 rounded-xl border border-lux-cream/12 bg-lux-surface-2 px-3">
      {entries.map(([key, value]) => (
        <div
          key={key}
          className="flex items-baseline justify-between gap-3 py-2.5"
        >
          <dt className="text-[12px] text-lux-text-soft">
            {AUDIT_LOG.detail.contextLabel[key] ?? key}
          </dt>
          <dd className="text-[13px] break-words text-lux-cream">
            {formatContextValue(key, value)}
          </dd>
        </div>
      ))}
    </dl>
  )
}

// Le corps de la fenêtre de détail, selon la forme de l'action : une modification (ancienne → nouvelle valeur de chaque champ), une
// création (la saisie), une suppression (l'instantané, et la mention qu'elle peut être restaurée), un événement (le contexte seul).
export function AuditLogDetailBody({ detail }: { detail: AuditLogDetail }) {
  const { changes, input, snapshot, context } = detail
  const hasContext = Object.keys(context).length > 0

  return (
    <>
      {changes.length > 0 ? (
        <Section title={`${AUDIT_LOG.detail.changes} · ${changes.length}`}>
          <div className="flex flex-col gap-2">
            {changes.map((change) => (
              <AuditLogChangeCard key={change.field} change={change} />
            ))}
          </div>
        </Section>
      ) : null}

      {input.length > 0 ? (
        <Section title={AUDIT_LOG.detail.input}>
          <EntryList entries={input} />
        </Section>
      ) : null}

      {snapshot.length > 0 ? (
        <>
          {isDeletion(detail.action) && detail.restorable ? (
            <p className="rounded-xl border border-lux-gold/30 bg-lux-gold/8 px-3 py-2.5 text-[12.5px] text-lux-text-soft">
              {AUDIT_LOG.detail.deletedNotice}
            </p>
          ) : null}
          <Section title={AUDIT_LOG.detail.snapshot}>
            <EntryList entries={snapshot} />
          </Section>
        </>
      ) : null}

      {hasContext ? (
        <Section title={AUDIT_LOG.detail.context}>
          <ContextList context={context} />
        </Section>
      ) : null}
    </>
  )
}
