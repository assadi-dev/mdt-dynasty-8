"use client"

import { usePathname } from "next/navigation"
import { useCallback, useMemo, useState } from "react"

import { Dialog, DialogContent } from "@/components/ui/dialog"
import { cn } from "@/lib/utils"

import {
  modalContext,
  type ModalContextType,
  type ModalSize,
} from "./modal-context"

type ModalState = Pick<ModalContextType, "isOpen" | "isLocked" | "options">

const CLOSED: ModalState = { isOpen: false, isLocked: false, options: null }

const SIZE_CLASS = {
  sm: "sm:max-w-sm",
  md: "sm:max-w-md",
  lg: "sm:max-w-lg",
} satisfies Record<ModalSize, string>

// La fenêtre est rendue dans un portail, hors du shell `theme-lux` : elle reprend la classe.
const MODAL_CLASS = "theme-lux gap-5 p-6 ring-lux-cream/12"

// La fenêtre unique de l'application : `useModalController().open({ components })` y affiche
// n'importe quel contenu (formulaire, confirmation…). Monté une fois, dans `Providers`, sous
// TanStack Query et nuqs : le contenu y retrouve ces contextes.
export function ModalProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<ModalState>(CLOSED)

  const open = useCallback<ModalContextType["open"]>(
    (options) => setState({ isOpen: true, isLocked: false, options }),
    []
  )
  // Ferme sans vider le contenu : il reste le temps de l'animation de sortie (voir
  // `onOpenChangeComplete`).
  const close = useCallback(
    () =>
      setState((previous) =>
        previous.isOpen
          ? { ...previous, isOpen: false, isLocked: false }
          : previous
      ),
    []
  )
  const lock = useCallback(
    (isLocked: boolean) =>
      setState((previous) =>
        previous.isLocked === isLocked ? previous : { ...previous, isLocked }
      ),
    []
  )

  // La route change (retour arrière, lien) : la fenêtre d'une page ne reste pas sur la suivante.
  // L'état s'ajuste pendant le rendu plutôt que dans un effet (react.dev/learn/you-might-not-need-an-effect).
  const pathname = usePathname()
  const [lastPathname, setLastPathname] = useState(pathname)
  if (pathname !== lastPathname) {
    setLastPathname(pathname)
    close()
  }

  const value = useMemo(
    () => ({ ...state, open, close, lock }),
    [state, open, close, lock]
  )
  const { options } = state

  return (
    <modalContext.Provider value={value}>
      {children}
      <Dialog
        open={state.isOpen}
        // Une alerte ne se ferme pas par un clic à côté, comme `AlertDialog`.
        disablePointerDismissal={
          options?.disablePointerDismissal ?? options?.role === "alertdialog"
        }
        onOpenChange={(next) => {
          if (!next && !state.isLocked) close()
        }}
        // Le contenu part une fois la fermeture animée terminée, pas avant : sinon la fenêtre
        // se viderait pendant qu'elle disparaît.
        onOpenChangeComplete={(isOpen) => {
          if (isOpen) return
          setState((previous) =>
            previous.isOpen ? previous : { ...previous, options: null }
          )
        }}
      >
        <DialogContent
          showCloseButton={false}
          role={options?.role ?? "dialog"}
          className={cn(
            MODAL_CLASS,
            SIZE_CLASS[options?.size ?? "sm"],
            options?.contentClassName
          )}
        >
          {options?.components}
        </DialogContent>
      </Dialog>
    </modalContext.Provider>
  )
}
