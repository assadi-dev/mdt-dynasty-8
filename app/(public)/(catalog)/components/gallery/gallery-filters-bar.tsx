"use client"

import { cn } from "cn"
import { ChevronDown, SlidersHorizontal } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"

import {
  PropertyFiltersFields,
  PropertyFiltersSubmit,
} from "@/app/(public)/catalog/components/property-filters-fields"
import { VISIBLE_WITHOUT_JS } from "@/app/(public)/catalog/lib/visible-without-js"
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
} from "../../services/gallery.utils"

const TEXTS = CATALOG.gallery.filters

// Le bouton « Filtres » entre **en fondu seulement** : un `RevealItem` `staggered` sans décalage de départ (`from`
// vide : ni glissement ni échelle). Il rejoint la cascade de l'en-tête de la section (`RevealOnView`), à la suite de
// son titre ; hors d'une cascade, il s'affiche tel quel.
const FADE = {}

// Le bouton de la barre, du gabarit des anciennes listes (maquette : 44 px de haut, rayon 6, texte en Jost) ; ouvert,
// fond et contour or comme le bouton « Filtres » du back-office.
const TRIGGER =
  "h-11 w-full gap-2.5 rounded-md border-lux-cream/12 bg-lux-surface-1 px-4 font-lux-body text-[12.5px] font-semibold text-lux-cream hover:bg-lux-surface-3 data-popup-open:border-lux-gold data-popup-open:bg-lux-gold/16 aria-expanded:bg-lux-gold/16 lg:w-auto dark:border-lux-cream/12 dark:bg-lux-surface-1 dark:hover:bg-lux-surface-3 dark:data-popup-open:border-lux-gold dark:data-popup-open:bg-lux-gold/16"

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
// Les champs et « Valider » sont ceux du panneau du catalogue complet (`PropertyFiltersFields`,
// `PropertyFiltersSubmit`, `app/(public)/catalog/components/`), qui y ajoute le tri.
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
            <PropertyFiltersFields
              draft={draft}
              onChange={setDraft}
              types={types}
              categories={categories}
            />
            <PropertyFiltersSubmit />
          </form>
        </PopoverContent>
      </Popover>
    </RevealItem>
  )
}
