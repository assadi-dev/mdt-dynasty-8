"use client"

import type { PublicDecorator } from "@/features/decorators/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import { DecoratorDetailModal } from "../components/modal/decorator-detail-modal"

// Ouvre la fenêtre d'un décorateur (un clic sur sa carte de `/decorators`). Largeur `md` (448 px) ; le portrait remplit le
// haut de la fenêtre jusqu'aux bords (pas de marge), et la fenêtre défile si l'écran est trop court pour la fiche.
export function useDecoratorDetailModal() {
  const { open } = useModalController()

  return (decorator: PublicDecorator) =>
    open({
      size: "md",
      components: <DecoratorDetailModal decorator={decorator} />,
      contentClassName: "max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto p-0",
    })
}
