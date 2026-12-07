import { cn } from "cn"
import { ArrowUpRight, Bell } from "lucide-react"
import Link from "next/link"

import { OverflowText } from "@/components/shared/OverflowText/overflow-text"
import { CATALOG } from "@/constants/catalog"
import { APP_PAGES } from "@/core/page-and-routes"
import type { GalleryProperty } from "@/features/gallery/dto/schema"

import type { PhotoLoading } from "../lib/photo-loading"
import { ParallaxPhoto } from "./parallax-photo"
import { StatusBadge } from "./status-badge"

// Une carte pleine largeur sur mobile, la moitié dès `sm`, 313 px sur grand écran.
const DEFAULT_SIZES =
  "(min-width: 1280px) 313px, (min-width: 640px) 50vw, 100vw"

// La carte d'un bien de la Galerie (maquette `WMevK`, 313 × 400, rayon 8) : la photo plein cadre sous un voile, l'état en
// haut à gauche, puis un panneau pilule de verre en bas avec le nom et un bouton rond. Partagée avec la page
// `/properties`, qui montre les mêmes cartes en grille (cf. maquette/decisions/catalogue-biens.md §5).
//
// **Parallax** : la photo est une `ParallaxPhoto`, comme celles des biens d'exception de la Sélection. Elle avance moins
// vite que sa carte au défilement, sans jamais être agrandie (ni au survol : la carte n'a pas de zoom), n'a aucun
// mouvement sous `prefers-reduced-motion` et en a deux fois moins sur écran tactile.
//
// **Un nom trop long défile** (`OverflowText`, `components/shared/OverflowText/`) au lieu d'être coupé net : en boucle sur
// écran tactile, au survol ou au focus de la carte (`data-overflow-scope`) avec une souris, jamais en mouvement réduit.
// Au repos, il est tronqué par « … ».
//
// Le nom (Cormorant) et le bouton sont plus petits que dans la maquette (23 px et 54 px) : le nom fait 12 px sur mobile et
// 16 px dès `sm`, le bouton 24 puis 28 px, à peu près la taille du texte. Le panneau n'a plus de hauteur fixe (74 px
// dans la maquette, juste de quoi loger le bouton de 54 px) : il épouse son contenu, avec la même marge autour du
// bouton qu'à gauche du nom.
//
// Un bien disponible a le contour et le panneau or ; un bien indisponible passe en noir et blanc, sous un voile plus
// dense, avec un panneau neutre, un nom atténué et une cloche à la place de la flèche. **La carte entière est un lien vers
// la fiche du bien** (`/properties/[id]`) dans les deux cas : le parcours de la cloche (prévenir l'agence qu'on s'intéresse
// à un bien pris, cf. maquette/decisions/catalogue-biens.md §7) n'est pas dessiné, la fiche est en attendant le seul
// endroit où elle peut mener.
//
// **Lien étiré** (comme `DecoratorCard`) : un `Link` vide couvre toute la carte (`absolute inset-0`) et porte le nom
// accessible « Voir la fiche de … » ; le nom reste un titre à part, que les lecteurs d'écran trouvent par leurs titres. Le
// rond de droite n'est donc plus un bouton mais une `div` décorative (`aria-hidden`), qui répond au survol de la
// **carte** (`group`) : le fond du rond s'éclaire et l'icône s'anime une fois (`animate-lux-arrow-slide` : la flèche sort
// en haut à droite et revient par le bas à gauche ; `animate-lux-bell-ring` : la cloche se balance). Rien ne bouge sous
// `prefers-reduced-motion` (`motion-safe:`) ni sur écran tactile (le survol de Tailwind n'y est pas actif). Le halo de
// focus est posé sur la carte (`has-focus-visible`) : le lien est dans un cadre `overflow-hidden`, qui couperait le sien.
export function PropertyGalleryCard({
  property,
  heading: Heading = "h3",
  sizes = DEFAULT_SIZES,
  photoLoading,
  className,
}: {
  property: GalleryProperty
  // Le niveau du nom : `h3` sous le titre d'une page, `h4` sous le titre d'une catégorie (la Galerie de l'accueil).
  heading?: "h3" | "h4"
  // La largeur de la carte selon l'écran (`sizes` de la photo) : à régler quand la grille de l'appelant n'est pas celle
  // du défaut (le catalogue complet a deux colonnes dès le mobile).
  sizes?: string
  // Comment charger la photo : différée par défaut.
  photoLoading?: PhotoLoading
  className?: string
}) {
  const available = property.status === "available"
  const ActionIcon = available ? ArrowUpRight : Bell

  return (
    <article
      data-overflow-scope
      className={cn(
        "group relative flex h-100 flex-col justify-end overflow-hidden rounded-lg border bg-secondary p-2.5 has-focus-visible:shadow-lux-focus",
        available ? "border-foreground/18" : "border-foreground/8",
        className
      )}
    >
      <Link
        href={APP_PAGES.catalogProperty(property.id).path}
        aria-label={CATALOG.property.open(property.name)}
        className="absolute inset-0 z-10 rounded-lg outline-none"
      />
      <ParallaxPhoto
        {...photoLoading}
        src={property.coverUrl}
        sizes={sizes}
        className={cn(!available && "grayscale")}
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
          "dark relative flex items-center gap-2.5 overflow-hidden rounded-full border p-1.5 pl-4 backdrop-blur-[10px] sm:pl-5",
          available
            ? "border-tint/30 bg-surface-warm/85"
            : "border-foreground/12 bg-secondary/85"
        )}
      >
        <Heading
          className={cn(
            "min-w-0 flex-1 font-lux text-xs leading-normal font-medium sm:text-base",
            available ? "text-foreground" : "text-subtle"
          )}
        >
          <OverflowText>{property.name}</OverflowText>
        </Heading>
        <div
          aria-hidden
          className={cn(
            "grid size-6 shrink-0 place-items-center overflow-hidden rounded-full border transition-colors sm:size-7",
            available
              ? "border-tint/40 bg-tint/16 text-gold-soft group-hover:bg-tint/30 dynasty:border-primary dynasty:bg-primary dynasty:text-primary-foreground dynasty:group-hover:bg-primary-soft"
              : "border-foreground/18 bg-foreground/6 text-subtle group-hover:bg-foreground/12"
          )}
        >
          <ActionIcon
            className={cn(
              "size-3 sm:size-3.5",
              available
                ? "motion-safe:group-focus-within:animate-lux-arrow-slide motion-safe:group-hover:animate-lux-arrow-slide"
                : "origin-top motion-safe:group-focus-within:animate-lux-bell-ring motion-safe:group-hover:animate-lux-bell-ring"
            )}
          />
        </div>
      </div>
    </article>
  )
}
