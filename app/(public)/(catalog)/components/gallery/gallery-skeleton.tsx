import { PropertyGalleryCardSkeleton } from "@/app/(public)/catalog/components/property-gallery-card-skeleton"

// Le squelette de la Galerie, aux dimensions des vraies catégories (en-tête de 40 px, cartes de 400) : la page ne bouge
// pas quand les biens arrivent. Il n'apparaît qu'au premier chargement sans données préchargées.
const BLOCK = "animate-pulse rounded-lg bg-lux-surface-1"

export function GallerySkeleton() {
  return (
    <div aria-hidden className="flex flex-col gap-14.5">
      {[0, 1, 2].map((category) => (
        <div key={category} className="flex flex-col gap-6">
          <div className={`${BLOCK} h-10 w-2/3 sm:w-1/2`} />
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {[0, 1, 2, 3].map((card) => (
              <PropertyGalleryCardSkeleton key={card} />
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
