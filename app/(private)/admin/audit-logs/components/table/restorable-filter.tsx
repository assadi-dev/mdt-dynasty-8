"use client"

import { ArchiveRestoreIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { AUDIT_LOG } from "@/constants/audit-log"
import { cn } from "@/lib/utils"

// Même gabarit que les filtres de la barre d'outils (`DataTableMultiSelectFilter`) ; actif : fond et texte or.
const BUTTON =
  "h-[38px] gap-2 rounded-[10px] border-foreground/12 bg-card px-3 text-[12.5px] font-semibold text-foreground hover:bg-foreground/8 max-sm:w-full dark:border-foreground/12 dark:bg-card dark:hover:bg-foreground/8"
const BUTTON_ACTIVE =
  "border-primary/16 bg-primary/16 text-gold hover:bg-primary/20 dark:border-primary/16 dark:bg-primary/16 dark:hover:bg-primary/20"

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
