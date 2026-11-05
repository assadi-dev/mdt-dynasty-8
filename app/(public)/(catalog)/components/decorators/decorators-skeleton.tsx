// Le squelette du carrousel, aux dimensions des vraies cartes (portrait 250 × 340, nom, style) : la page ne bouge pas
// quand les décorateurs arrivent. Il n'apparaît qu'au premier chargement sans données préchargées.
const BLOCK = "animate-pulse rounded-md bg-lux-surface-1"

export function DecoratorsSkeleton() {
  return (
    <div aria-hidden className="flex gap-6 overflow-hidden">
      {[0, 1, 2, 3].map((card) => (
        <div key={card} className="flex w-62.5 shrink-0 flex-col gap-4">
          <div className={`${BLOCK} h-85`} />
          <div className="flex flex-col gap-2">
            <div className={`${BLOCK} h-5.5 w-40`} />
            <div className={`${BLOCK} h-4 w-32`} />
          </div>
        </div>
      ))}
    </div>
  )
}
