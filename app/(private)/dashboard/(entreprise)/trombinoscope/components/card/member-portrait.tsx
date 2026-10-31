"use client"

import { CameraOffIcon } from "lucide-react"
import { useState } from "react"

import { TEAM_MEMBER } from "@/constants/team-member"
import type { TeamMember } from "@/features/employees/dto/schema"
import { toInitials } from "@/lib/full-name"

// Le fond d'une carte, sous le rang et le nom : la photo qui remplit la carte jusqu'aux bords, sous un
// dégradé sombre pour que le nom et le numéro se lisent ; ou, sans photo, un monogramme doré (les
// initiales « Prénom Nom ») et « Photo non renseignée ». Occupe toute la carte (`absolute inset-0`) :
// la carte est `relative`, son contenu passe au-dessus.
export function MemberPortrait({ member }: { member: TeamMember }) {
  // L'adresse qui n'a pas pu se charger (signature périmée, fichier absent) : le monogramme revient.
  // Une autre adresse (une nouvelle photo) retente.
  const [failedUrl, setFailedUrl] = useState<string>()
  const photoUrl =
    member.photoUrl && member.photoUrl !== failedUrl ? member.photoUrl : null

  if (photoUrl) {
    return (
      <>
        {/* Image du navigateur (adresse signée) : `next/image` n'a rien à optimiser ici. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={photoUrl}
          src={photoUrl}
          alt=""
          draggable={false}
          loading="lazy"
          onError={() => setFailedUrl(photoUrl)}
          className="absolute inset-0 size-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-scrim-hero-bottom"
        />
      </>
    )
  }

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[radial-gradient(ellipse_at_50%_35%,#2a2219,var(--color-lux-surface-1))] pb-10">
      <span
        aria-hidden="true"
        className="grid size-[76px] place-items-center rounded-full border border-lux-gold/16 bg-lux-gold/16 text-[26px] font-semibold tracking-[1px] text-lux-gold"
      >
        {toInitials(member)}
      </span>
      <span className="inline-flex items-center gap-[5px] text-[11px] text-lux-muted">
        <CameraOffIcon aria-hidden="true" className="size-[11px]" />
        {TEAM_MEMBER.card.noPhoto}
      </span>
    </div>
  )
}
