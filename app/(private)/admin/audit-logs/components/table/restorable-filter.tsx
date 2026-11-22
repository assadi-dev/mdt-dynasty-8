"use client"

import { ArchiveRestoreIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { AUDIT_LOG } from "@/constants/audit-log"
import { cn } from "@/lib/utils"

// Même gabarit que les filtres de la barre d'outils (`DataTableMultiSelectFilter`) ; actif : fond et texte or.
const BUTTON =
  "h-[38px] gap-2 rounded-[10px] border-lux-cream/12 bg-lux-surface-1 px-3 text-[12.5px] font-semibold text-lux-cream hover:bg-lux-cream/8 max-sm:w-full dark:border-lux-cream/12 dark:bg-lux-surface-1 dark:hover:bg-lux-cream/8"
const BUTTON_ACTIVE =
  "border-lux-gold/16 bg-lux-gold/16 text-lux-gold hover:bg-lux-gold/20 dark:border-lux-gold/16 dark:bg-lux-gold/16 dark:hover:bg-lux-gold/20"

// « À restaurer » : un bouton à bascule qui ne garde que les suppressions que rien n'a restaurées depuis. Réservé au rôle système
// (`audit-log:restore`) : la page ne le montre qu'à lui, l'API refuse les autres.
export function RestorableFilter({
  value,
  onValueChange,
}: {
  value: boolean
  onValueChange: (value: boolean) => void
}) {
  return (
    <Button
      type="button"
      variant="outline"
      aria-pressed={value}
      onClick={() => onValueChange(!value)}
      className={cn(BUTTON, value && BUTTON_ACTIVE)}
    >
      <ArchiveRestoreIcon aria-hidden="true" className="size-[15px]" />
      {AUDIT_LOG.filter.restorable}
    </Button>
  )
}
