"use client"

import { CameraIcon } from "lucide-react"

import { RevealItem } from "@/components/shared/Motion/reveal"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { EMPLOYEE } from "@/constants/employee"
import { useModalController } from "@/hooks/use-modal-controller"
import { showUserInitials } from "@/lib/user-session"

import { ChangeProfilePhotoModal } from "./modal/change-profile-photo-modal"

// La fenêtre « Changer ma photo » défile sur un écran court : le recadrage est le contenu le plus haut. Un
// formulaire ne se ferme pas par un faux clic à côté, la saisie serait perdue.
const PHOTO_MODAL = {
  size: "lg",
  contentClassName: "max-h-[calc(100dvh-2rem)] overflow-y-auto",
  disablePointerDismissal: true,
} as const

// Le médaillon de la carte de « Mon profil » : la photo (cadre carré 1:1 montré en rond), les initiales à
// défaut, et un bouton appareil photo qui ouvre la fenêtre pour la changer. `employeeId` est la fiche du compte
// connecté : sans fiche (donnée anormale), il n'y a rien à changer et le bouton disparaît. Le bouton est sombre
// à icône or : la page n'a qu'un seul bouton or plein (« Enregistrer »).
export function ProfileAvatar({
  name,
  employeeId,
  photoUrl,
}: {
  name: string
  employeeId: string | null
  photoUrl: string | null
}) {
  const { open } = useModalController()

  return (
    <RevealItem
      as="span"
      from={{ scale: 0.6, y: 0 }}
      className="relative block size-20"
    >
      <Avatar className="size-full border-4 border-lux-surface-1">
        {photoUrl ? <AvatarImage src={photoUrl} alt={name} /> : null}
        <AvatarFallback className="bg-lux-gold text-2xl font-semibold text-lux-ink">
          {showUserInitials(name)}
        </AvatarFallback>
      </Avatar>
      {employeeId ? (
        <button
          type="button"
          aria-label={EMPLOYEE.photoModal.open}
          title={EMPLOYEE.photoModal.open}
          onClick={() =>
            open({
              components: (
                <ChangeProfilePhotoModal
                  employeeId={employeeId}
                  name={name}
                  photoUrl={photoUrl}
                />
              ),
              ...PHOTO_MODAL,
            })
          }
          className="absolute -right-1 -bottom-1 grid size-8 place-items-center rounded-full border-2 border-lux-surface-1 bg-lux-ink text-lux-gold transition-colors outline-none hover:bg-lux-ink-deep focus-visible:ring-2 focus-visible:ring-lux-gold/60"
        >
          <CameraIcon aria-hidden="true" className="size-4" />
        </button>
      ) : null}
    </RevealItem>
  )
}
