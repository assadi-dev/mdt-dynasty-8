"use client"

import type { PublicDecorator } from "@/features/decorators/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import { decoratorDetailWindow } from "../components/modal/decorator-detail-modal"

// Ouvre la fenêtre d'un décorateur (un clic sur sa carte de `/decorators`).
export function useDecoratorDetailModal() {
  const { open } = useModalController()

  return (decorator: PublicDecorator) => open(decoratorDetailWindow(decorator))
}
