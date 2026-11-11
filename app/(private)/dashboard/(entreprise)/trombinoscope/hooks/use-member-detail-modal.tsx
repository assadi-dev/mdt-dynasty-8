"use client"

import type { TeamMember } from "@/features/employees/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import { MemberDetailModal } from "../components/modal/member-detail-modal"
import type { TeamMemberAbilities } from "../types/team-member"

// Ouvre la fenêtre de fiche d'un membre (un clic sur sa carte). Largeur `md` (448 px) : `sm` (384 px)
// serrait la fiche. Le portrait remplit le haut de la fenêtre jusqu'aux bords (pas de marge), et la
// fenêtre défile si l'écran est trop court pour la fiche.
export function useMemberDetailModal(abilities: TeamMemberAbilities) {
  const { open } = useModalController()

  return (member: TeamMember) =>
    open({
      size: "md",
      components: (
        <MemberDetailModal
          member={member}
          canReadEmployee={abilities.canReadEmployee}
        />
      ),
      contentClassName: "max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto p-0",
    })
}
