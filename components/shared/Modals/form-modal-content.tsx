"use client"

import type { LucideIcon } from "lucide-react"

import { CustomFormModalContent } from "./custom-form-modal-content"
import { ModalHeader } from "./modal-header"

// Contenu d'une fenêtre qui porte un formulaire, à passer à `useModalController().open()` :
// titre (avec une `icon` facultative à sa gauche), description, croix de fermeture, puis le
// formulaire (`children`). Pour un en-tête différent (avatar, médaillon…), voir
// `CustomFormModalContent`.
export function FormModalContent({
  title,
  description,
  icon,
  children,
}: {
  title: string
  description?: React.ReactNode
  icon?: LucideIcon
  children: React.ReactNode
}) {
  return (
    <CustomFormModalContent
      header={
        <ModalHeader title={title} description={description} icon={icon} />
      }
    >
      {children}
    </CustomFormModalContent>
  )
}
