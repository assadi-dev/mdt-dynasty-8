"use client"

import {
  CakeIcon,
  LandmarkIcon,
  MapPinIcon,
  PhoneIcon,
  UserIcon,
} from "lucide-react"

import {
  DetailField,
  DetailSection,
} from "@/components/shared/DetailPanel/detail-section"
import { Button } from "@/components/ui/button"
import { DialogTitle } from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { EMPLOYEE } from "@/constants/employee"
import { TEAM_MEMBER } from "@/constants/team-member"
import { NotFound } from "@/core/http/http-errors"
import type { TeamMember } from "@/features/employees/dto/schema"
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard"
import { useModalController } from "@/hooks/use-modal-controller"
import { formatIsoDateLong, parseIsoDate } from "@/lib/iso-date"
import { toFullName } from "@/lib/full-name"

import { EmployeeDetailAccount } from "@/app/(private)/dashboard/(entreprise)/employees/components/detail/employee-detail-account"
import { EmployeeDetailClose } from "@/app/(private)/dashboard/(entreprise)/employees/components/detail/employee-detail-header"
import { useFetchEmployee } from "@/app/(private)/dashboard/(entreprise)/employees/hooks/use-fetch-employee"
import { formatEmployeeZones } from "@/app/(private)/dashboard/(entreprise)/employees/services/employees.utils"
import { MemberPortrait } from "../card/member-portrait"
import { RoleChip } from "../card/role-chip"

const copyMessages = (success: string) => ({
  success,
  error: EMPLOYEE.error.copy,
})

// La fenêtre de fiche d'un membre de l'équipe : le portrait de la carte en grand (photo ou monogramme,
// nom, grade), puis les sections de la fiche, comme le panneau de la page Employés (mêmes briques :
// `DetailSection`, `DetailField`, `EmployeeDetailAccount`).
//
// Ce que la carte montre (nom, grade, photo, numéro) vient du membre : il s'affiche tout de suite. Le
// reste (IBAN, genre, date de naissance, affectation, compte de connexion) est la fiche entière, lue
// par `GET /api/v1/employee/[id]` : il faut `employee:read` (`canReadEmployee`). Sans ce droit, la route
// n'est pas appelée et un mot le dit : le trombinoscope ne montre jamais plus que ce que le rôle lit.
export function MemberDetailModal({
  member,
  canReadEmployee,
}: {
  member: TeamMember
  canReadEmployee: boolean
}) {
  const { close } = useModalController()
  const copy = useCopyToClipboard()
  const {
    data: employee,
    error,
    isError,
    refetch,
  } = useFetchEmployee(member.id, undefined, canReadEmployee)

  const birthDate = parseIsoDate(employee?.birthDate)

  return (
    <>
      <header className="relative flex h-60 flex-col justify-between overflow-hidden bg-lux-surface-1">
        <MemberPortrait member={member} />
        <div className="relative flex justify-end p-3">
          <EmployeeDetailClose onClose={close} />
        </div>
        <div className="relative flex flex-col gap-1.5 px-[18px] pb-3.5">
          <DialogTitle className="truncate text-[19px] font-bold text-white">
            {toFullName(member)}
          </DialogTitle>
          <div className="flex">
            <RoleChip role={member.role} />
          </div>
        </div>
      </header>

      <DetailSection title={EMPLOYEE.detail.contact}>
        <DetailField
          icon={PhoneIcon}
          label={EMPLOYEE.detail.phone}
          value={member.phone}
          noValue={EMPLOYEE.noValue}
          copyLabel={EMPLOYEE.detail.copyPhone}
          onCopy={(value) =>
            copy(value, {
              success: TEAM_MEMBER.success.copyPhone,
              error: TEAM_MEMBER.error.copyPhone,
            })
          }
        />
        {employee ? (
          <DetailField
            icon={LandmarkIcon}
            label={EMPLOYEE.detail.iban}
            value={employee.iban}
            noValue={EMPLOYEE.noValue}
            mono
            copyLabel={EMPLOYEE.detail.copyIban}
            onCopy={(value) =>
              copy(value, copyMessages(EMPLOYEE.success.copyIban))
            }
          />
        ) : null}
      </DetailSection>

      {!canReadEmployee ? (
        <p className="border-t border-lux-cream/12 px-[18px] py-[13px] text-[12px] text-lux-muted italic">
          {TEAM_MEMBER.detail.restricted}
        </p>
      ) : employee ? (
        <>
          <DetailSection title={TEAM_MEMBER.detail.identity}>
            <DetailField
              icon={UserIcon}
              label={TEAM_MEMBER.detail.gender}
              value={EMPLOYEE.gender[employee.gender]}
              noValue={EMPLOYEE.noValue}
            />
            <DetailField
              icon={CakeIcon}
              label={TEAM_MEMBER.detail.birthDate}
              value={birthDate ? formatIsoDateLong(birthDate) : ""}
              noValue={EMPLOYEE.noValue}
            />
          </DetailSection>
          <DetailSection title={EMPLOYEE.detail.assignment}>
            <DetailField
              icon={MapPinIcon}
              label={
                employee.zones.length > 1
                  ? EMPLOYEE.detail.zones
                  : EMPLOYEE.detail.zone
              }
              value={formatEmployeeZones(employee.zones)}
              noValue={EMPLOYEE.noZone}
            />
          </DetailSection>
          <EmployeeDetailAccount
            employee={employee}
            onCopyEmail={(value) =>
              copy(value, copyMessages(EMPLOYEE.success.copyEmail))
            }
          />
        </>
      ) : isError ? (
        <div
          role="alert"
          className="flex flex-col items-center gap-3 border-t border-lux-cream/12 px-6 py-8 text-center"
        >
          <p className="text-sm text-lux-text-soft">
            {error instanceof NotFound
              ? EMPLOYEE.detail.notFound
              : EMPLOYEE.detail.error}
          </p>
          {error instanceof NotFound ? null : (
            <Button
              type="button"
              variant="outline"
              onClick={() => refetch()}
              className="h-9 rounded-md border-lux-gold/50 bg-transparent px-4 text-lux-gold hover:bg-lux-gold/12 hover:text-lux-gold-soft dark:border-lux-gold/50 dark:bg-transparent dark:hover:bg-lux-gold/12"
            >
              {EMPLOYEE.detail.retry}
            </Button>
          )}
        </div>
      ) : (
        <div
          role="status"
          aria-label={EMPLOYEE.detail.loading}
          className="flex flex-col gap-3 border-t border-lux-cream/12 px-[18px] py-[13px]"
        >
          <Skeleton className="h-10 w-full bg-lux-cream/8" />
          <Skeleton className="h-10 w-full bg-lux-cream/8" />
          <Skeleton className="h-9 w-full bg-lux-cream/8" />
        </div>
      )}
    </>
  )
}
