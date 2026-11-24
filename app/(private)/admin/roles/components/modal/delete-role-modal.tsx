"use client"

import { ConfirmModalContent } from "@/components/shared/Modals/confirm-modal-content"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Skeleton } from "@/components/ui/skeleton"
import { ROLE } from "@/constants/role"
import type { RoleListItem } from "@/features/roles/dto/schema"
import { toFullName, toInitials } from "@/lib/full-name"

import { useFetchRoleMembers } from "../../hooks/use-fetch-role-members"
import { useRoleMutation } from "../../hooks/use-role-mutation"

// Au-delà, la liste des membres se résume en « + N autres ».
const LISTED_MEMBERS = 5

// Contenu de la confirmation de suppression d'un rôle, à ouvrir avec `role: "alertdialog"`. Un rôle
// ne se supprime que sans membre : tant qu'il en a, la fenêtre les liste (ce sont eux qu'il faut
// passer à un autre rôle, depuis la page Comptes) et la confirmation reste désactivée. Le toast part
// de la mutation ; `mutateAsync` lève en cas d'échec, la fenêtre reste alors ouverte.
export function DeleteRoleModal({ role }: { role: RoleListItem }) {
  const { remove } = useRoleMutation()
  const hasMembers = role.memberCount > 0
  const members = useFetchRoleMembers(role.id, hasMembers)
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
      confirmLabel={ROLE.button.deleteRole}
      pendingLabel={ROLE.button.deleting}
      isConfirmDisabled={hasMembers}
      onConfirm={() => remove.mutateAsync({ id: role.id })}
    >
      {hasMembers ? (
        <ul className="flex flex-col gap-2 rounded-md border border-foreground/12 bg-card p-3.5">
          {members.isPending
            ? Array.from({ length: Math.min(role.memberCount, 3) }, (_, i) => (
                <li key={i}>
                  <Skeleton className="h-8 w-full" />
                </li>
              ))
            : null}
          {listed.map((member) => (
            <li
              key={member.id}
              className="flex items-center gap-2.5 text-sm text-fg-2"
            >
              <Avatar className="size-7">
                <AvatarFallback className="bg-tint/16 text-[11px] text-gold">
                  {toInitials(member)}
                </AvatarFallback>
              </Avatar>
              <span className="min-w-0 flex-1 truncate">
                {toFullName(member)}
              </span>
              <span className="text-xs text-meta">{role.name}</span>
            </li>
          ))}
          {hidden > 0 ? (
            <li className="text-xs text-meta">
              + {hidden} {ROLE.dialog.others}
            </li>
          ) : null}
        </ul>
      ) : (
        <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3.5 py-3 text-xs text-danger-text">
          {ROLE.dialog.warning}
        </p>
      )}
    </ConfirmModalContent>
  )
}
