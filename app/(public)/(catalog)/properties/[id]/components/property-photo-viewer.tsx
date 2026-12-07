"use client"

import "react-photo-view/dist/react-photo-view.css"

import { cn } from "cn"
import { Expand } from "lucide-react"
import dynamic from "next/dynamic"
import { useRef } from "react"

import { PropertyPhoto } from "@/app/(public)/catalog/components/property-photo"
import { CATALOG } from "@/constants/catalog"
import type { CatalogPropertyPhoto } from "@/features/properties/dto/schema"

import { toPhotoRail, usePhotoViewer } from "../hooks/use-photo-viewer"
import { PropertyPhotoRail } from "./property-photo-rail"

const TEXTS = CATALOG.property.gallery

// La visionneuse plein écran de `react-photo-view` (déjà installée, v1.2.7), en version **contrôlée** (`PhotoSlider` :
// `images`, `visible` + `onClose`, `index` + `onIndexChange`) plutôt que `PhotoProvider` / `PhotoView` : ceux-ci ne
// connaissent que les photos rendues dans la page, alors que le rail n'en montre que cinq. Elle n'est chargée qu'au
// navigateur, et seulement à la première ouverture : elle n'alourdit pas le premier rendu. Elle gère le glissé au doigt,
// le zoom, Échap et les flèches du clavier ; sa bannière affiche « 3 / 12 ».
const PhotoSlider = dynamic(
  () => import("react-photo-view").then((module) => module.PhotoSlider),
  { ssr: false }
)

// La galerie de la fiche : la photo principale (un bouton qui ouvre la visionneuse sur elle) et, dès deux photos, le rail
// de vignettes (`PropertyPhotoRail`). Grand écran : la photo à gauche, le rail vertical à droite, de la même hauteur ;
// mobile : le rail passe dessous, à l'horizontale. Un bien à une seule photo n'a pas de rail.
//
// La photo principale est la couverture au chargement (`preload` via `priority` de `PropertyPhoto` : c'est l'image la
// plus grande au-dessus de la ligne de flottaison). Choisir une vignette la remplace ; fermer la visionneuse laisse la
// photo qu'on y regardait, et rend le focus à la photo principale.
//
// **Mouvement** : aucun ajouté (`animation-expert`) : `data-catalog-gallery`, `data-catalog-photo` (clé = id du média, un
// nouvel élément à chaque changement de photo), `data-catalog-thumb`.
export function PropertyPhotoViewer({
  name,
  photos,
}: {
  // Le nom du bien : il décrit chaque photo (`alt`), pour les moteurs de recherche d'images.
  name: string
  photos: CatalogPropertyPhoto[]
}) {
  const viewer = usePhotoViewer()
  const mainRef = useRef<HTMLButtonElement>(null)
  const total = photos.length
  const current = photos[viewer.index] ?? photos[0]
  const rail = toPhotoRail(total)

  return (
    <section
      data-catalog-gallery
      aria-label={TEXTS.label}
      className={cn(
        "flex flex-col gap-2 md:grid md:gap-3",
        rail.shown > 0 &&
          "md:grid-cols-[minmax(0,1fr)_8.5rem] lg:grid-cols-[minmax(0,1fr)_10rem]"
      )}
    >
      <div className="relative aspect-[4/3] overflow-hidden rounded-lg border border-foreground/18 bg-secondary sm:aspect-[16/10]">
        {current ? (
          <button
            ref={mainRef}
            type="button"
            onClick={viewer.open}
            aria-label={TEXTS.open(viewer.index + 1, total)}
            className="group absolute inset-0 cursor-zoom-in focus-visible:shadow-lux-focus focus-visible:outline-none"
          >
            <span
              key={current.id}
              data-catalog-photo
              className="pointer-events-none absolute inset-0"
            >
              <PropertyPhoto
                src={current.url}
                alt={TEXTS.alt(name, viewer.index + 1, total)}
                sizes="(min-width: 1440px) 1100px, (min-width: 768px) 80vw, 100vw"
                priority
              />
            </span>
            <span
              aria-hidden
              className="dark absolute right-3 bottom-3 inline-flex items-center gap-2 rounded-full border border-foreground/20 bg-background/65 px-3 py-1.5 font-lux-body text-[11px] tracking-[0.12em] text-foreground tabular-nums transition-colors group-hover:border-line"
            >
              <Expand className="size-3.5 text-gold-soft" />
              {viewer.index + 1} / {total}
            </span>
          </button>
        ) : (
          // Les photos ont disparu entre la lecture du bien et celle de ses photos : l'image de secours.
          <PropertyPhoto src={null} sizes="100vw" />
        )}
      </div>

      {rail.shown > 0 && (
        <PropertyPhotoRail
          name={name}
          photos={photos.slice(0, rail.shown)}
          total={total}
          hidden={rail.hidden}
          selected={viewer.index}
          onSelect={viewer.select}
          onMore={viewer.openAt}
        />
      )}

      {total > 0 && viewer.hasOpened && (
        <PhotoSlider
          images={photos.map((photo) => ({ key: photo.id, src: photo.url }))}
          visible={viewer.isOpen}
          onClose={viewer.close}
          index={viewer.index}
          onIndexChange={viewer.select}
          afterClose={() => mainRef.current?.focus()}
        />
      )}
    </section>
  )
}
