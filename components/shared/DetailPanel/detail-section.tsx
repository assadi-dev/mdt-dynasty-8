import { CopyIcon, type LucideIcon } from "lucide-react"

import { cn } from "@/lib/utils"

// Un bloc du panneau : un titre en petites capitales, séparé du précédent par un filet.
export function DetailSection({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <section className="flex flex-col gap-[9px] border-t border-lux-cream/12 px-[18px] py-[13px]">
      <h3 className="text-[9.5px] font-bold tracking-[0.12em] text-lux-muted uppercase">
        {title}
      </h3>
      {children}
    </section>
  )
}

// Une valeur de la fiche : icône, intitulé, valeur, et, avec `onCopy`, un bouton pour la copier. Une
// valeur absente s'écrit `noValue` et n'a rien à copier. `multiline` : un texte long (une description)
// passe à la ligne au lieu d'être tronqué.
export function DetailField({
  icon: Icon,
  label,
  value,
  noValue,
  mono = false,
  multiline = false,
  copyLabel,
  onCopy,
}: {
  icon: LucideIcon
  label: string
  value: string
  noValue: string
  mono?: boolean
  multiline?: boolean
  copyLabel?: string
  onCopy?: (value: string) => void
}) {
  return (
    <div
      className={cn("flex gap-2.5", multiline ? "items-start" : "items-center")}
    >
      <span
        aria-hidden="true"
        className="grid size-7 shrink-0 place-items-center rounded-[7px] bg-lux-cream/8 text-lux-muted"
      >
        <Icon className="size-[13px]" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-px">
        <span className="text-[10.5px] text-lux-muted">{label}</span>
        <span
          className={cn(
            "text-[13px] font-semibold text-lux-cream",
            multiline
              ? "leading-snug font-normal text-lux-text-soft"
              : "truncate",
            mono && "font-mono tracking-wide uppercase"
          )}
        >
          {value || noValue}
        </span>
      </div>
      {value && onCopy ? (
        <button
          type="button"
          onClick={() => onCopy(value)}
          aria-label={copyLabel}
          className="grid size-[26px] shrink-0 cursor-pointer place-items-center rounded-[7px] border border-lux-cream/12 text-lux-muted outline-none hover:bg-lux-cream/8 hover:text-lux-cream focus-visible:shadow-lux-focus"
        >
          <CopyIcon aria-hidden="true" className="size-3" />
        </button>
      ) : null}
    </div>
  )
}
