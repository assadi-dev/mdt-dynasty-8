"use client"

import { BriefcaseBusinessIcon, CameraIcon, XIcon } from "lucide-react"
import { useState } from "react"

import { EMPLOYEE } from "@/constants/employee"
import type { Employee } from "@/features/employees/dto/schema"
import { toFullName, toInitials } from "@/lib/full-name"

const CHIP =
  "inline-flex items-center gap-[5px] rounded-full border border-foreground/20 bg-background/65 px-[9px] py-[3px] text-[11px] leading-none font-semibold text-foreground"

// La croix du panneau : aussi dans ses états de chargement et d'erreur.
export function EmployeeDetailClose({ onClose }: { onClose: () => void }) {
  return (
    <button
      type="button"
      onClick={onClose}
      aria-label={EMPLOYEE.detail.close}
      className="grid size-[30px] cursor-pointer place-items-center rounded-full bg-background/65 text-foreground outline-none hover:bg-background/85 focus-visible:shadow-lux-focus"
    >
      <XIcon aria-hidden="true" className="size-3.5" />
    </button>
  )
}

// Le portrait (maquette `o1hT1q`) : la photo de l'employé, centrée et recadrée pour remplir la zone
// (`object-cover object-center`) ; sans photo, ou si elle ne se charge pas, le monogramme en tient
// lieu. Le dégradé foncit vers le bas pour que le nom et les pastilles restent lisibles.
export function EmployeeDetailHeader({
  employee,
  onClose,
  onChangePhoto,
}: {
  employee: Employee
  onClose: () => void
  // « Changer la photo » (`employee:update-photo` ou rôle système) : la pastille, en haut à gauche comme sur le
  // panneau des décorateurs, n'existe qu'avec cette action.
  onChangePhoto?: () => void
}) {
  const role = employee.account?.role
  // L'adresse qui n'a pas pu se charger (signature périmée, fichier absent) : le monogramme revient.
  // Une autre adresse (une nouvelle photo) retente.
  const [failedUrl, setFailedUrl] = useState<string>()
  const photoUrl =
    employee.photoUrl && employee.photoUrl !== failedUrl
      ? employee.photoUrl
      : null

  return (
    <header className="dark relative flex h-60 flex-col justify-between overflow-hidden bg-primary/12">
      {photoUrl ? (
        // Image du navigateur (adresse signée) : `next/image` n'a rien à optimiser ici.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={photoUrl}
          src={photoUrl}
          alt=""
          draggable={false}
          onError={() => setFailedUrl(photoUrl)}
          className="absolute inset-0 size-full object-cover object-center"
        />
      ) : (
        <span
          aria-hidden="true"
          className="absolute inset-0 grid place-items-center pb-12 text-[96px] font-bold text-gold/30"
        >
          {toInitials(employee)}
        </span>
      )}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-linear-to-b from-background/20 via-transparent via-35% to-card/85"
      />
      <div className="relative flex items-start justify-between p-3">
        {onChangePhoto ? (
          <button
            type="button"
            onClick={onChangePhoto}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-foreground/20 bg-background/65 px-2.5 py-1.5 text-[11.5px] leading-none font-semibold text-foreground backdrop-blur-lux-sm outline-none hover:bg-background/85 focus-visible:shadow-lux-focus"
          >
            <CameraIcon aria-hidden="true" className="size-3.5" />
            {EMPLOYEE.detail.changePhoto}
          </button>
        ) : (
          <span />
        )}
        <EmployeeDetailClose onClose={onClose} />
      </div>
      <div className="relative flex flex-col gap-1.5 px-[18px] pb-3.5">
        <h2 className="truncate text-[19px] font-bold text-white">
          {toFullName(employee)}
        </h2>
        <div className="flex flex-wrap gap-1.5">
          <span className={CHIP}>
            <BriefcaseBusinessIcon
              aria-hidden="true"
              className="size-[11px] text-gold"
            />
            {role?.name ?? EMPLOYEE.noGrade}
          </span>
          <span className={CHIP}>{EMPLOYEE.gender[employee.gender]}</span>
        </div>
      </div>
    </header>
  )
}
