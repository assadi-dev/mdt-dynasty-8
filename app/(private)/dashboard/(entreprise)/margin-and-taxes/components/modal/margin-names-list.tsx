import { MARGIN } from "@/constants/margin"
import type { TransactionType } from "@/features/transaction-types/dto/schema"

// Au-delà, la liste des noms se résume en « + N autres ».
const LISTED_NAMES = 5

// Les noms des marges visées par une fenêtre (suppression, affectation à un secteur) : cinq au plus, puis
// « + N autres ».
export function MarginNamesList({ margins }: { margins: TransactionType[] }) {
  const listed = margins.slice(0, LISTED_NAMES)
  const hidden = margins.length - listed.length

  return (
    <ul className="flex flex-col gap-1 rounded-md border border-lux-cream/12 bg-lux-surface-1 px-3.5 py-3 text-sm text-lux-text-soft">
      {listed.map((margin) => (
        <li key={margin.id}>{margin.name}</li>
      ))}
      {hidden > 0 ? (
        <li className="text-lux-text-dim">
          + {hidden} {MARGIN.dialog.others}
        </li>
      ) : null}
    </ul>
  )
}
