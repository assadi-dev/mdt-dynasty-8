"use client"

import LoaderSpinner from "@/components/shared/Icons/LoaderSpinner"
import { ModalHeader } from "@/components/shared/Modals/modal-header"
import { PROPERTY } from "@/constants/property"
import { useModalLock } from "@/hooks/use-modal-lock"

const T = PROPERTY.saving

// La fenêtre d'attente de l'ajout d'un bien : elle reste ouverte tant que les photos partent et que le bien
// se crée, et l'utilisateur ne peut pas la fermer (ni Échap, ni un clic à côté, pas de croix). C'est le
// formulaire qui la ferme, à la fin de l'ajout (`close()`), réussi ou non. À ouvrir avec
// `role: "alertdialog"` : ce rôle désactive déjà la fermeture par un clic à côté.
export function SavingPropertyModal() {
  useModalLock(true)

  return (
    <>
      <ModalHeader title={T.title} description={T.description} />
      <div
        role="status"
        className="flex items-center gap-3 rounded-lg border border-lux-cream/12 bg-lux-surface-1 px-4 py-3.5 text-sm text-lux-muted"
      >
        <LoaderSpinner aria-hidden="true" className="h-6 w-6 text-lux-gold" />
        {T.status}
      </div>
    </>
  )
}
