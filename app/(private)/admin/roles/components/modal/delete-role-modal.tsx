"use client"

import { useId, useState } from "react"

import { ConfirmModalContent } from "@/components/shared/Modals/confirm-modal-content"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { ROLE } from "@/constants/role"
import type { RoleListItem } from "@/features/roles/dto/schema"
import { toFullName, toInitials } from "@/lib/full-name"

import { useFetchRoleMembers } from "../../hooks/use-fetch-role-members"
import { useRoleMutation } from "../../hooks/use-role-mutation"
import { defaultHeirId, toHeirOptions } from "../../services/roles.utils"

// Au-delà, la liste des membres se résume en « + N autres ».
const LISTED_MEMBERS = 5

// Contenu de la confirmation de suppression d'un rôle, à ouvrir avec `role: "alertdialog"`. Un rôle
// qui a des membres ne se supprime qu'en leur donnant un autre rôle : la liste des membres, puis le
// choix du rôle d'accueil (obligatoire, par défaut le rôle juste en dessous). Le toast part de la
// mutation ; `mutateAsync` lève en cas d'échec, la fenêtre reste alors ouverte.
export function DeleteRoleModal({
  role,
  roles,
}: {
  role: RoleListItem
  roles: RoleListItem[]
}) {
  const { remove } = useRoleMutation()
  const hasMembers = role.memberCount > 0
  const members = useFetchRoleMembers(role.id, hasMembers)
  const options = toHeirOptions(roles, role)
  const [heirId, setHeirId] = useState<string | undefined>(() =>
    defaultHeirId(roles, role)
  )
  const selectId = useId()
  const listed = members.data?.slice(0, LISTED_MEMBERS) ?? []
  const hidden = (members.data?.length ?? 0) - listed.length

  return (
    <ConfirmModalContent
      tone="destructive"
      title={`${ROLE.dialog.deleteTitle} « ${role.name} » ?`}
      description={
        role.memberCount === 0
          ? ROLE.dialog.deleteDescriptionNone
          : role.memberCount === 1
            ? ROLE.dialog.deleteDescriptionOne
            : `${role.memberCount} ${ROLE.dialog.deleteDescriptionMany}`
      }
      confirmLabel={
        hasMembers ? ROLE.button.deleteAndReassign : ROLE.button.deleteRole
      }
      pendingLabel={ROLE.button.deleting}
      isConfirmDisabled={hasMembers && !heirId}
      onConfirm={() =>
        remove.mutateAsync({
          id: role.id,
          reassignToId: hasMembers ? heirId : undefined,
        })
      }
    >
      {hasMembers ? (
        <div className="flex flex-col gap-4">
          <ul className="flex flex-col gap-2 rounded-md border border-lux-cream/12 bg-lux-surface-1 p-3.5">
            {members.isPending
              ? Array.from(
                  { length: Math.min(role.memberCount, 3) },
                  (_, i) => (
                    <li key={i}>
                      <Skeleton className="h-8 w-full" />
                    </li>
                  )
                )
              : null}
            {listed.map((member) => (
              <li
                key={member.id}
                className="flex items-center gap-2.5 text-sm text-lux-text-soft"
              >
                <Avatar className="size-7">
                  <AvatarFallback className="bg-lux-gold/16 text-[11px] text-lux-gold">
                    {toInitials(member)}
                  </AvatarFallback>
                </Avatar>
                <span className="min-w-0 flex-1 truncate">
                  {toFullName(member)}
                </span>
                <span className="text-xs text-lux-text-dim">{role.name}</span>
              </li>
            ))}
            {hidden > 0 ? (
              <li className="text-xs text-lux-text-dim">
                + {hidden} {ROLE.dialog.others}
              </li>
            ) : null}
          </ul>

          <div className="flex flex-col gap-2">
            <Label htmlFor={selectId} className="text-lux-text-soft">
              {ROLE.dialog.reassign}
            </Label>
            <Select
              items={options}
              value={heirId ?? null}
              onValueChange={(next) => setHeirId(next ?? undefined)}
            >
              <SelectTrigger
                id={selectId}
                className="w-full rounded-md border-lux-cream/12 bg-lux-surface-1 px-3.5 text-lux-cream hover:bg-lux-surface-3 focus-visible:border-lux-gold/50 focus-visible:shadow-lux-focus focus-visible:ring-0 data-placeholder:text-lux-text-dim data-[size=default]:h-11 dark:bg-lux-surface-1 dark:hover:bg-lux-surface-3"
              >
                <SelectValue placeholder={ROLE.dialog.reassignPlaceholder} />
              </SelectTrigger>
              <SelectContent
                alignItemWithTrigger={false}
                align="start"
                className="theme-lux ring-lux-cream/12"
              >
                {options.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-lux-text-dim">
              {ROLE.dialog.reassignRequired}
            </p>
          </div>
        </div>
      ) : null}

      <p className="rounded-md border border-lux-alert-strong/30 bg-lux-alert-strong/10 px-3.5 py-3 text-xs text-lux-alert-soft">
        {ROLE.dialog.warning}
      </p>
    </ConfirmModalContent>
  )
}
