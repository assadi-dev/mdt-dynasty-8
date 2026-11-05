"use client"

import { SearchIcon } from "lucide-react"

import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

// Champ de recherche des listes du back-office (maquette BO V4) : loupe à gauche, fond
// `lux-surface-1`, 38 px. Pleine largeur par défaut ; `className` règle la largeur (380 px sur la
// barre d'outils d'une liste). `inputClassName` règle le champ lui-même (la hauteur et le rayon du filtre de la Galerie
// du catalogue : 44 px, rayon 6). Les textes viennent de l'appelant (`constants/<entité>.ts`).
export function SearchField({
  value,
  onChange,
  label,
  placeholder,
  className,
  inputClassName,
}: {
  value: string
  onChange: (value: string) => void
  label: string
  placeholder: string
  className?: string
  inputClassName?: string
}) {
  return (
    <div className={cn("relative w-full", className)}>
      <SearchIcon
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3 size-[15px] -translate-y-1/2 text-lux-muted"
      />
      <Input
        type="search"
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={cn(
          "h-[38px] rounded-[10px] border-lux-cream/12 bg-lux-surface-1 pr-3 pl-[37px] text-[12.5px] text-lux-cream placeholder:text-lux-muted focus-visible:border-lux-gold/50 focus-visible:shadow-lux-focus focus-visible:ring-0 dark:bg-lux-surface-1",
          inputClassName
        )}
      />
    </div>
  )
}
