import { cn } from "@/lib/utils"

// Sous `sm`, une fenêtre se pose en bas de l'écran, comme une feuille (maquette `z2ewXv`) : collée au bord
// bas, coins hauts arrondis, au plus 92 % de la hauteur (elle défile au-delà), qui monte du bas à
// l'ouverture. Dès `sm`, rien ne change : la fenêtre centrée. À passer à `contentClassName` de
// `useModalController().open()`, avec `SheetGrabber` en tête du contenu.
export const MOBILE_SHEET_CLASS =
  "max-sm:top-auto max-sm:bottom-0 max-sm:left-0 max-sm:max-h-[92dvh] max-sm:max-w-full max-sm:translate-x-0 max-sm:translate-y-0 max-sm:overflow-y-auto max-sm:rounded-b-none max-sm:rounded-t-3xl max-sm:p-4 max-sm:pb-6 max-sm:data-open:slide-in-from-bottom-10 max-sm:data-open:zoom-in-100 max-sm:data-closed:slide-out-to-bottom-10 max-sm:data-closed:zoom-out-100"

// La poignée d'une feuille : un trait centré en haut, visible seulement sous `sm`. Décorative (la
// croix de l'en-tête ferme la fenêtre).
export function SheetGrabber({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      data-slot="sheet-grabber"
      className={cn("-mt-2 -mb-2 flex justify-center sm:hidden", className)}
    >
      <span className="h-1 w-10 rounded-full bg-foreground/20" />
    </div>
  )
}
