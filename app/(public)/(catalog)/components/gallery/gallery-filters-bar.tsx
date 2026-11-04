"use client"

import { cn } from "cn"
import { ChevronDown, Search, SearchCheck } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { CATALOG } from "@/constants/catalog"

import type { GalleryFiltersDraft } from "../../services/gallery.utils"

const TEXTS = CATALOG.gallery.filters

// Le champ de la maquette : 44 px de haut, fond `lux-surface-1`, liseré crème, rayon 6.
const FIELD =
  "h-11 rounded-md border-lux-cream/12 bg-lux-surface-1 font-lux-body text-[12.5px] text-lux-cream placeholder:text-lux-text-dim focus-visible:border-lux-gold/50 focus-visible:ring-0 focus-visible:shadow-lux-focus md:text-[12.5px] dark:bg-lux-surface-1"

// Une liste de choix native : accessible au clavier et au lecteur d'écran, et son menu s'ouvre au-dessus de la page
// dans le thème du système (un menu Base UI est rendu hors de `.theme-lux`, il perdrait la palette lux). Sa flèche est
// celle de la maquette.
function FilterSelect({
  label,
  value,
  onChange,
  className,
  children,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  className?: string
  children: React.ReactNode
}) {
  return (
    <div className={cn("relative", className)}>
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={cn(
          FIELD,
          "w-full appearance-none border pr-9 pl-3.5 outline-none *:bg-lux-surface-1 *:text-lux-cream"
        )}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-3 size-3.5 -translate-y-1/2 text-lux-text-dim"
      />
    </div>
  )
}

// La barre de filtres de la Galerie (maquette `WMevK`) : recherche d'une adresse, catégorie, disponibilité et « Valider ».
// **Contrôlée** : le brouillon est à la section, qui sait aussi le remettre à zéro (« Réinitialiser les filtres » de
// l'état vide). Rien n'est filtré avant « Valider » (ou Entrée dans la recherche), comme la barre du catalogue
// complet (cf. maquette/decisions/catalogue-biens.md §3).
export function GalleryFiltersBar({
  draft,
  categories,
  onDraftChange,
  onSubmit,
}: {
  draft: GalleryFiltersDraft
  categories: { id: string; name: string }[]
  onDraftChange: (draft: GalleryFiltersDraft) => void
  onSubmit: () => void
}) {
  return (
    <form
      role="search"
      aria-label={TEXTS.label}
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit()
      }}
      className="flex flex-wrap items-center gap-2.5 lg:pb-2.5"
    >
      <div className="relative w-full lg:w-62.5">
        <Search
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-3.5 size-3.5 -translate-y-1/2 text-lux-text-dim"
        />
        <Input
          type="text"
          enterKeyHint="search"
          autoComplete="off"
          aria-label={TEXTS.search}
          placeholder={TEXTS.searchPlaceholder}
          value={draft.search}
          onChange={(event) =>
            onDraftChange({ ...draft, search: event.target.value })
          }
          className={cn(FIELD, "pl-9")}
        />
      </div>

      <FilterSelect
        label={TEXTS.category}
        value={draft.categoryId}
        onChange={(categoryId) => onDraftChange({ ...draft, categoryId })}
        className="min-w-0 flex-1 lg:w-42 lg:flex-none"
      >
        <option value="">{TEXTS.allCategories}</option>
        {categories.map((category) => (
          <option key={category.id} value={category.id}>
            {category.name}
          </option>
        ))}
      </FilterSelect>

      <FilterSelect
        label={TEXTS.availability}
        value={draft.availability}
        onChange={(availability) =>
          onDraftChange({
            ...draft,
            availability: availability as GalleryFiltersDraft["availability"],
          })
        }
        className="min-w-0 flex-1 lg:w-39.5 lg:flex-none"
      >
        <option value="">{TEXTS.allAvailabilities}</option>
        <option value="available">{TEXTS.available}</option>
        <option value="unavailable">{TEXTS.unavailable}</option>
      </FilterSelect>

      <Button
        type="submit"
        className="h-11 w-full gap-2.25 rounded-md border-0 bg-lux-gold px-5 font-lux-body text-[12.5px] font-semibold tracking-[0.4px] text-lux-ink hover:bg-lux-gold-soft focus-visible:shadow-lux-focus focus-visible:ring-0 lg:w-auto"
      >
        <SearchCheck aria-hidden className="size-3.75" />
        {TEXTS.submit}
      </Button>
    </form>
  )
}
