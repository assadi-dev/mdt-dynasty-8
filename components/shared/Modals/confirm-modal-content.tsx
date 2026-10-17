"use client"

import { Loader2Icon, TriangleAlertIcon } from "lucide-react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { MODAL } from "@/constants/modal"
import { useModalController } from "@/hooks/use-modal-controller"
import { useModalLock } from "@/hooks/use-modal-lock"

import { ModalHeader } from "./modal-header"

type ConfirmModalContentProps = {
  title: string
  description: React.ReactNode
  confirmLabel: string
  // Libellé du bouton pendant l'envoi.
  pendingLabel?: string
  cancelLabel?: string
  // `destructive` : bouton rouge et pictogramme d'alerte. À ouvrir avec `role: "alertdialog"`.
  tone?: "default" | "destructive"
  isLoading?: boolean
  closeOnConfirm?: boolean
  closeOnCancel?: boolean
  // L'action confirmée. Elle notifie elle-même son échec (le toast part du hook de mutation) et
  // doit alors lever : la fenêtre reste ouverte pour réessayer.
  onConfirm?: () => Promise<unknown>
  onCancel?: () => Promise<void>
  /**
   * Contenu additionnel entre la description et le pied de modale (ex. la liste des éléments
   * visés, ou un champ "tapez CONFIRMER pour continuer"). Le champ et sa validation restent à
   * la charge de l'appelant : cette modale ne fait que l'afficher et respecter
   * `isConfirmDisabled`.
   */
  children?: React.ReactNode
  /** Désactive le bouton de confirmation en plus de l'état de chargement (ex. formulaire de confirmation invalide). */
  isConfirmDisabled?: boolean
}

/**
 * Contenu de modale de confirmation, à passer à `useModalController().open()`.
 *
 * Toute action destructive ou groupée passe par là : la confirmation est le
 * garde-fou du produit, pas une politesse d'interface.
 */
export function ConfirmModalContent({
  title,
  description,
  confirmLabel,
  pendingLabel = MODAL.button.pending,
  cancelLabel = MODAL.button.cancel,
  tone = "default",
  isLoading = false,
  closeOnConfirm = true,
  closeOnCancel = true,
  onConfirm,
  onCancel,
  children,
  isConfirmDisabled = false,
}: ConfirmModalContentProps) {
  const { close } = useModalController()
  const [isPending, setPending] = useState(false)
  const isBusy = isLoading || isPending

  // En plein envoi, ni Échap ni un clic à côté ne ferment la fenêtre.
  useModalLock(isBusy)

  async function handleCancel() {
    await onCancel?.()
    if (closeOnCancel) close()
  }

  async function handleConfirm() {
    setPending(true)
    try {
      await onConfirm?.()
    } catch {
      // L'échec est déjà notifié par l'appelant : la fenêtre reste ouverte, la saisie aussi.
      setPending(false)
      return
    }
    // Fermée, le bouton reste « en cours » le temps de l'animation de sortie.
    if (closeOnConfirm) close()
    else setPending(false)
  }

  return (
    <>
      <div className="flex items-start gap-4">
        {tone === "destructive" ? (
          <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-lux-alert-strong/16 text-lux-alert-soft">
            <TriangleAlertIcon className="size-6" />
          </span>
        ) : null}
        <ModalHeader title={title} description={description} />
      </div>

      {children}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="outline"
          onClick={handleCancel}
          disabled={isBusy}
          className="h-10 rounded-md px-5"
        >
          {cancelLabel}
        </Button>
        <Button
          type="button"
          variant={tone === "destructive" ? "destructive" : "default"}
          onClick={handleConfirm}
          disabled={isBusy || isConfirmDisabled}
          className="h-10 rounded-md px-5 font-semibold"
        >
          {isBusy ? <Loader2Icon className="animate-spin" /> : null}
          {isBusy ? pendingLabel : confirmLabel}
        </Button>
      </div>
    </>
  )
}
