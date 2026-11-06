import { DecoratorCardSkeleton } from "@/app/(public)/catalog/components/decorator-card-skeleton"

// Le squelette du carrousel, aux dimensions des vraies cartes (portrait 250 × 340, nom, style) : la page ne bouge pas
// quand les décorateurs arrivent. Il n'apparaît qu'au premier chargement sans données préchargées.
export function DecoratorsSkeleton() {
  return (
    <div aria-hidden className="flex gap-6 overflow-hidden">
      {[0, 1, 2, 3].map((card) => (
        <DecoratorCardSkeleton key={card} className="w-62.5 shrink-0" />
      ))}
    </div>
  )
}
