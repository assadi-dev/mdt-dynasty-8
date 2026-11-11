// Le squelette de la mosaïque, aux dimensions exactes des cartes (656 × 620, vignettes 330 / 266) : la page ne
// bouge pas quand les biens arrivent. Il n'apparaît qu'au premier chargement sans données préchargées.
const BLOCK = "animate-pulse rounded-lg bg-lux-surface-2"

export function SelectionSkeleton() {
  return (
    <div aria-hidden className="flex flex-col gap-6 sm:h-155 sm:flex-row">
      <div className={`${BLOCK} h-120 sm:h-full sm:w-1/2 sm:shrink-0`} />
      <div className="grid gap-6 sm:h-full sm:flex-1 sm:grid-cols-2">
        <div className="flex flex-col gap-6 sm:h-full">
          <div className={`${BLOCK} h-70 sm:h-auto sm:flex-[330_1_0%]`} />
          <div className={`${BLOCK} h-70 sm:h-auto sm:flex-[266_1_0%]`} />
        </div>
        <div className="flex flex-col gap-6 sm:h-full">
          <div className={`${BLOCK} h-70 sm:h-auto sm:flex-[266_1_0%]`} />
          <div className={`${BLOCK} h-70 sm:h-auto sm:flex-[330_1_0%]`} />
        </div>
      </div>
    </div>
  )
}
