"use client"

import { cn } from "cn"
import { SearchCheck } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { VISIBLE_WITHOUT_JS } from "@/app/(public)/catalog/lib/visible-without-js"
import { MenuSelect } from "@/components/shared/Inputs/menu-select"
import { SearchField } from "@/components/shared/Inputs/search-field"
import { RevealItem } from "@/components/shared/Motion/reveal"
import { Button } from "@/components/ui/button"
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

// Chaque élément de la barre entre **en fondu seulement**, l'un après l'autre : un `RevealItem` `staggered` sans
// décalage de départ (`from` vide : ni glissement ni échelle). Ils rejoignent la cascade de l'en-tête de la section
// (`RevealOnView`), à la suite de son titre ; hors d'une cascade, ils s'affichent tels quels.
const FADE = {}

// Les champs de la maquette : 44 px de haut, rayon 6, le texte en Jost normal. Posés sur les briques partagées des
// barres d'outils (`SearchField`, `MenuSelect`, 38 px et rayon 10 par défaut).
const FIELD = "h-11 rounded-md"
const SELECT =
  "w-full rounded-md pl-3.5 font-lux-body font-normal data-[size=default]:h-11"

// La barre de filtres de la Galerie (maquette `WMevK`) : recherche d'une adresse, type de bien, disponibilité et
// « Valider ». **Elle ne filtre pas la galerie** : « Valider » (ou Entrée dans la recherche) mène au catalogue complet,
// `/properties`, avec les filtres posés en paramètres de l'URL (`toPropertiesUrl`), qui sont ceux de la liste des biens
// (cf. maquette/decisions/catalogue-biens.md §3). Les choix du type sont les types de biens **visibles**, lus en base
// (`types`) ; le premier, « Tous les types », ne pose aucun filtre. Le brouillon n'est qu'à la barre : rien d'autre
// n'a besoin de le lire ni de le remettre à zéro.
//
// Composants shadcn : `SearchField` (`Input`), `MenuSelect` (`Select` de Base UI) et `Button`. La liste s'ouvre dans un
// portail hors de `.theme-lux` : `MenuSelect` y repose la classe du thème.
export function GalleryFiltersBar({
  types,
}: {
  types: { id: string; name: string }[]
}) {
  const router = useRouter()
  const [draft, setDraft] = useState(EMPTY_GALLERY_FILTERS)

  const typeItems = [
    { value: ALL, label: TEXTS.allTypes },
    ...types.map((type) => ({ value: type.id, label: type.name })),
  ]
  const availabilityItems = [
    { value: ALL, label: TEXTS.allAvailabilities },
    { value: "true", label: TEXTS.available },
    { value: "false", label: TEXTS.unavailable },
  ]

  return (
    <form
      role="search"
      aria-label={TEXTS.label}
      onSubmit={(event) => {
        event.preventDefault()
        router.push(toPropertiesUrl(draft))
      }}
      className="flex flex-wrap items-center gap-2.5 lg:pb-2.5"
    >
      <RevealItem
        staggered
        from={FADE}
        className={cn("w-full lg:w-62.5", VISIBLE_WITHOUT_JS)}
      >
        <SearchField
          value={draft.search}
          onChange={(search) => setDraft({ ...draft, search })}
          label={TEXTS.search}
          placeholder={TEXTS.searchPlaceholder}
          inputClassName={FIELD}
        />
      </RevealItem>

      <RevealItem
        staggered
        from={FADE}
        className={cn(
          "min-w-0 flex-1 lg:w-42 lg:flex-none",
          VISIBLE_WITHOUT_JS
        )}
      >
        <MenuSelect
          label={TEXTS.type}
          items={typeItems}
          value={draft.typeId || ALL}
          onValueChange={(typeId) =>
            setDraft({ ...draft, typeId: typeId === ALL ? "" : typeId })
          }
          className={SELECT}
        />
      </RevealItem>

      <RevealItem
        staggered
        from={FADE}
        className={cn(
          "min-w-0 flex-1 lg:w-39.5 lg:flex-none",
          VISIBLE_WITHOUT_JS
        )}
      >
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
      </RevealItem>

      <RevealItem
        staggered
        from={FADE}
        className={cn("w-full lg:w-auto", VISIBLE_WITHOUT_JS)}
      >
        <Button
          type="submit"
          className="h-11 w-full gap-2.25 rounded-md border-0 bg-lux-gold px-5 font-lux-body text-[12.5px] font-semibold tracking-[0.4px] text-lux-ink hover:bg-lux-gold-soft focus-visible:shadow-lux-focus focus-visible:ring-0 lg:w-auto"
        >
          <SearchCheck aria-hidden className="size-3.75" />
          {TEXTS.submit}
        </Button>
      </RevealItem>
    </form>
  )
}
