import { MOBILE_SHEET_CLASS } from "@/components/shared/Modals/mobile-sheet"
import { cn } from "@/lib/utils"

// La fenêtre des réalisations : **hauteur fixe**, avec ou sans image, sans marge intérieure (l'affiche va jusqu'aux
// bords), en bas de l'écran sur mobile. La largeur s'ajoute à part.
export const WORKS_WINDOW_CLASS = cn(
  MOBILE_SHEET_CLASS,
  "flex h-[min(760px,calc(100dvh-3rem))] max-h-[calc(100dvh-3rem)] flex-col gap-0 overflow-hidden rounded-[18px] bg-card p-0 text-foreground max-sm:overflow-hidden max-sm:p-0"
)

// La largeur de la fiche, posée sur la couleur de carte pour que le voile de l'affiche s'y fonde.
export const WORKS_SHEET_WIDTH_CLASS = "sm:max-w-[min(960px,calc(100%-3rem))]"
