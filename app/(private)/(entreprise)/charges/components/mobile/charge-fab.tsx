"use client"

import { PlusIcon } from "lucide-react"

import { Button } from "@/components/ui/button"

// Le bouton flottant de la vue mobile (maquette `ONIoK`) : « Ajouter une marge » / « Ajouter une taxe »,
// posé en bas à droite de l'écran, au-dessus du contenu. C'est le bouton or de la page : il remplace
// celui de la barre d'outils du tableau. À rendre hors de tout parent animé (`transform`), qui ferait
// de lui sa référence au lieu de l'écran.
export function ChargeFab({
  label,
  onClick,
}: {
  label: string
  onClick: () => void
}) {
  return (
    <Button
      type="button"
      onClick={onClick}
      className="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 h-[52px] gap-2 rounded-full px-5 text-[13.5px] font-bold shadow-lux-nav"
    >
      <PlusIcon aria-hidden="true" className="size-[18px]" />
      {label}
    </Button>
  )
}
