import type { LucideIcon } from "lucide-react"
import { motion } from "motion/react"

import { Skeleton } from "@/components/ui/skeleton"

import { popIn } from "./card-motion"

// Un mini indicateur de la maquette : médaillon et libellé, puis la valeur, et à droite une précision
// (« au total », une évolution, une date). `value` absente : squelette. `index` : rang d'entrée.
export function KpiTile({
  index,
  icon: Icon,
  label,
  value,
  aside,
}: {
  index: number
  icon: LucideIcon
  label: string
  value: React.ReactNode | undefined
  aside?: React.ReactNode
}) {
  return (
    <motion.li
      {...popIn(index)}
      aria-busy={value === undefined}
      className="flex min-w-0 flex-col gap-2.5 rounded-xl border border-lux-cream/12 bg-lux-surface-1 p-4"
    >
      <div className="flex min-w-0 items-center gap-2">
        <span
          aria-hidden="true"
          className="grid size-7 shrink-0 place-items-center rounded-[7px] bg-lux-gold/16 text-lux-gold"
        >
          <Icon className="size-3.5" />
        </span>
        <span className="truncate text-[12.5px] font-medium text-lux-muted">
          {label}
        </span>
      </div>
      <div className="flex min-w-0 items-end justify-between gap-2">
        {value === undefined ? (
          <Skeleton className="h-7 w-14 bg-lux-cream/8" />
        ) : (
          <span className="text-2xl leading-tight font-bold tracking-[-0.5px] text-lux-cream tabular-nums">
            {value}
          </span>
        )}
        {value === undefined ? null : aside}
      </div>
    </motion.li>
  )
}
