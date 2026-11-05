"use client"

import { cn } from "cn"
import { ChevronDown, SearchCheck, SlidersHorizontal } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { VISIBLE_WITHOUT_JS } from "@/app/(public)/catalog/lib/visible-without-js"
import { MenuSelect } from "@/components/shared/Inputs/menu-select"
import { SearchField } from "@/components/shared/Inputs/search-field"
import { RevealItem } from "@/components/shared/Motion/reveal"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { CATALOG } from "@/constants/catalog"

import {
  EMPTY_GALLERY_FILTERS,
  toPropertiesUrl,
  type GalleryFiltersDraft,
} from "../../services/gallery.utils"

const TEXTS = CATALOG.gallery.filters

// Une liste de choix de Base UI n'a pas de valeur vide : le choix « tous » porte cette valeur-ci, que le brouillon
// traduit en `""` (aucun filtre).
const ALL = "all"

// Le bouton « Filtres » entre **en fondu seulement** : un `RevealItem` `staggered` sans décalage de départ (`from`
// vide : ni glissement ni échelle). Il rejoint la cascade de l'en-tête de la section (`RevealOnView`), à la suite de
// son titre ; hors d'une cascade, il s'affiche tel quel.
const FADE = {}

// Le bouton de la barre, du gabarit des anciennes listes (maquette : 44 px de haut, rayon 6, texte en Jost) ; ouvert,
// fond et contour or comme le bouton « Filtres » du back-office.
const TRIGGER =
  "h-11 w-full gap-2.5 rounded-md border-lux-cream/12 bg-lux-surface-1 px-4 font-lux-body text-[12.5px] font-semibold text-lux-cream hover:bg-lux-surface-3 data-popup-open:border-lux-gold data-popup-open:bg-lux-gold/16 aria-expanded:bg-lux-gold/16 lg:w-auto dark:border-lux-cream/12 dark:bg-lux-surface-1 dark:hover:bg-lux-surface-3 dark:data-popup-open:border-lux-gold dark:data-popup-open:bg-lux-gold/16"

// Les champs du panneau : 44 px de haut, rayon 6, le texte en Jost normal. Posés sur les briques partagées des barres
// d'outils (`SearchField`, `MenuSelect`, 38 px et rayon 10 par défaut).
const FIELD = "h-11 rounded-md"
const SELECT =
  "w-full rounded-md pl-3.5 font-lux-body font-normal data-[size=default]:h-11"

// Le panneau : sur le thème lux (il s'ouvre dans un portail, hors de `.theme-lux`), 22 rem au plus et jamais plus large
// que l'écran moins les gouttières.
const PANEL =
  "theme-lux w-[min(22rem,calc(100vw-3rem))] rounded-xl p-4 shadow-[0_16px_40px_rgba(0,0,0,0.6)] ring-lux-cream/12"

type Choice = { id: string; name: string }

// Les filtres de la Galerie (maquette `WMevK`), **regroupés dans un seul menu** : le bouton « Filtres » ouvre un panneau
// avec la recherche d'une adresse, le type de bien, la catégorie, la disponibilité et « Valider ». **Ils ne filtrent pas
// la galerie** : « Valider » (ou Entrée dans la recherche) mène au catalogue complet, `/properties`, avec les filtres
// posés en paramètres de l'URL (`toPropertiesUrl`), qui sont ceux de la liste des biens (cf.
// maquette/decisions/catalogue-biens.md §3). Les choix du type et de la catégorie sont ceux qui sont **visibles**, lus
// en base (`types`, `categories`) ; le premier, « Tous les types » ou « Toutes les catégories », ne pose aucun filtre.
//
// Le brouillon vit dans la barre, hors du panneau (qui n'existe que fermé ou ouvert) : refermer le menu ne perd pas la
// saisie. Rien d'autre n'a besoin de le lire ni de le remettre à zéro.
//
// Composants shadcn : `Popover`, `SearchField` (`Input`), `MenuSelect` (`Select` de Base UI) et `Button`. Le formulaire
// est **dans** le panneau : celui-ci s'ouvre dans un portail, un bouton « Valider » posé hors du `<form>` ne le
// soumettrait pas.
export function GalleryFiltersBar({
  types,
  categories,
}: {
  types: Choice[]
  categories: Choice[]
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(EMPTY_GALLERY_FILTERS)

  const typeItems = [
    { value: ALL, label: TEXTS.allTypes },
    ...types.map((type) => ({ value: type.id, label: type.name })),
  ]
  const categoryItems = [
    { value: ALL, label: TEXTS.allCategories },
    ...categories.map((category) => ({
      value: category.id,
      label: category.name,
    })),
  ]
  const availabilityItems = [
    { value: ALL, label: TEXTS.allAvailabilities },
    { value: "true", label: TEXTS.available },
    { value: "false", label: TEXTS.unavailable },
  ]

  return (
    <RevealItem
      staggered
      from={FADE}
      className={cn("w-full lg:w-auto lg:pb-2.5", VISIBLE_WITHOUT_JS)}
    >
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <Button type="button" variant="outline" className={TRIGGER} />
          }
        >
          <SlidersHorizontal aria-hidden className="size-3.75" />
          {TEXTS.trigger}
          <ChevronDown
            aria-hidden
            className="ml-auto size-4 text-lux-muted lg:ml-1"
          />
        </PopoverTrigger>
        <PopoverContent align="end" aria-label={TEXTS.label} className={PANEL}>
          <form
            role="search"
            aria-label={TEXTS.label}
            onSubmit={(event) => {
              event.preventDefault()
              setOpen(false)
              router.push(toPropertiesUrl(draft))
            }}
            className="flex flex-col gap-3.5"
          >
            <SearchField
              value={draft.search}
              onChange={(search) => setDraft({ ...draft, search })}
              label={TEXTS.search}
              placeholder={TEXTS.searchPlaceholder}
              inputClassName={FIELD}
            />
            <MenuSelect
              label={TEXTS.type}
              items={typeItems}
              value={draft.typeId || ALL}
              onValueChange={(typeId) =>
                setDraft({ ...draft, typeId: typeId === ALL ? "" : typeId })
              }
              className={SELECT}
            />
            <MenuSelect
              label={TEXTS.category}
              items={categoryItems}
              value={draft.categoryId || ALL}
              onValueChange={(categoryId) =>
                setDraft({
                  ...draft,
                  categoryId: categoryId === ALL ? "" : categoryId,
                })
              }
              className={SELECT}
            />
            <MenuSelect
              label={TEXTS.availability}
              items={availabilityItems}
              value={draft.isAvailable || ALL}
              onValueChange={(isAvailable) =>
                setDraft({
                  ...draft,
                  isAvailable:
                    isAvailable === ALL
                      ? ""
                      : (isAvailable as GalleryFiltersDraft["isAvailable"]),
                })
              }
              className={SELECT}
            />
            <Button
              type="submit"
              className="h-11 w-full gap-2.25 rounded-md border-0 bg-lux-gold px-5 font-lux-body text-[12.5px] font-semibold tracking-[0.4px] text-lux-ink hover:bg-lux-gold-soft focus-visible:shadow-lux-focus focus-visible:ring-0"
            >
              <SearchCheck aria-hidden className="size-3.75" />
              {TEXTS.submit}
            </Button>
          </form>
        </PopoverContent>
      </Popover>
    </RevealItem>
  )
}
