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
    <section className="flex flex-col gap-[9px] border-t border-foreground/12 px-[18px] py-[13px]">
      <h3 className="text-[9.5px] font-bold tracking-[0.12em] text-muted-foreground uppercase">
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
        className="grid size-7 shrink-0 place-items-center rounded-[7px] bg-foreground/8 text-muted-foreground"
      >
        <Icon className="size-[13px]" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-px">
        <span className="text-[10.5px] text-muted-foreground">{label}</span>
        <span
          className={cn(
            "text-[13px] font-semibold text-foreground",
            multiline
              ? "leading-snug font-normal text-fg-2"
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
          className="grid size-[26px] shrink-0 cursor-pointer place-items-center rounded-[7px] border border-foreground/12 text-muted-foreground outline-none hover:bg-foreground/8 hover:text-foreground focus-visible:shadow-lux-focus"
        >
          <CopyIcon aria-hidden="true" className="size-3" />
        </button>
      ) : null}
    </div>
  )
}
