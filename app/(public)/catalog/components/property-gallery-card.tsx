import { cn } from "cn"
import { ArrowUpRight, Bell } from "lucide-react"

import type { GalleryProperty } from "@/features/gallery/dto/schema"

import { PropertyPhoto } from "./property-photo"
import { StatusBadge } from "./status-badge"

// La carte d'un bien de la Galerie (maquette `WMevK`, 313 × 400, rayon 8) : la photo plein cadre sous un voile, l'état en
// haut à gauche, puis un panneau pilule de verre en bas avec le nom (Cormorant, plus petit que les 23 px de la maquette : 12 px sur mobile, 16 px dès `sm`) et un rond d'action. Partagée
// avec la page `/properties`, qui montre les mêmes cartes en grille (cf. maquette/decisions/catalogue-biens.md §5).
//
// Un bien disponible a le contour et le panneau or ; un bien réservé ou loué passe en noir et blanc, sous un voile plus
// dense, avec un panneau neutre, un nom atténué et une cloche à la place de la flèche. Ni la flèche ni la cloche ne
// mènent encore quelque part : la fiche publique d'un bien (`/properties/[id]`) n'existe pas
// (cf. maquette/decisions/fiche-bien-catalogue.md) et le parcours de la cloche (prévenir l'agence qu'on s'intéresse à
// un bien pris) n'est pas dessiné. Ce sont des repères visuels (`aria-hidden`), pas des boutons morts.
export function PropertyGalleryCard({
  property,
  heading: Heading = "h3",
  className,
}: {
  property: GalleryProperty
  // Le niveau du nom : `h3` sous le titre d'une page, `h4` sous le titre d'une catégorie (la Galerie de l'accueil).
  heading?: "h3" | "h4"
  className?: string
}) {
  const available = property.status === "available"
  const ActionIcon = available ? ArrowUpRight : Bell

  return (
    <article
      className={cn(
        "group relative flex h-100 flex-col justify-end overflow-hidden rounded-lg border bg-lux-surface-2 p-2.5",
        available ? "border-lux-cream/18" : "border-lux-cream/8",
        className
      )}
    >
      <PropertyPhoto
        src={property.coverUrl}
        sizes="(min-width: 1280px) 313px, (min-width: 640px) 50vw, 100vw"
        className={cn(
          "transition-transform duration-700 ease-out group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100",
          !available && "grayscale"
        )}
      />
      <div
        aria-hidden
        className={cn(
          "absolute inset-0",
          available ? "bg-scrim-card" : "bg-scrim-card-unavailable"
        )}
      />

      <StatusBadge status={property.status} className="absolute top-3 left-3" />

      <div
        className={cn(
          "relative flex h-18.5 items-center gap-2.5 overflow-hidden rounded-full border pr-2.5 pl-6 backdrop-blur-[10px]",
          available
            ? "border-lux-gold/30 bg-lux-surface-3/85"
            : "border-lux-cream/12 bg-lux-surface-2/85"
        )}
      >
        <Heading
          className={cn(
            "min-w-0 flex-1 truncate font-lux text-xs leading-normal font-medium sm:text-base",
            available ? "text-lux-cream" : "text-lux-text-nav"
          )}
        >
          {property.name}
        </Heading>
        <span
          aria-hidden
          className={cn(
            "grid size-13.5 shrink-0 place-items-center rounded-full border",
            available
              ? "border-lux-gold/40 bg-lux-gold/16 text-lux-gold-soft"
              : "border-lux-cream/18 bg-lux-cream/6 text-lux-text-nav"
          )}
        >
          <ActionIcon className="size-5" />
        </span>
      </div>
    </article>
  )
}
