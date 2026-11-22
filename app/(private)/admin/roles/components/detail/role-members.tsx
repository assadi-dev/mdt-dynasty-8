"use client"

import { ListError } from "@/components/shared/ListStates/list-states"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Skeleton } from "@/components/ui/skeleton"
import { ROLE } from "@/constants/role"
import { toFullName, toInitials } from "@/lib/full-name"

import { useFetchRoleMembers } from "../../hooks/use-fetch-role-members"

const SKELETONS = 3

// L'onglet « Membres » : les employés dont le compte porte ce rôle, par nom. Le grade d'un employé
// se change depuis la page Employés, pas d'ici.
export function RoleMembers({ roleId }: { roleId: string }) {
  const members = useFetchRoleMembers(roleId)

  if (members.isError) return <ListError onRetry={() => members.refetch()} />

  if (members.isPending) {
    return (
      <ul className="flex flex-col gap-2">
        {Array.from({ length: SKELETONS }, (_, index) => (
          <li key={index}>
            <Skeleton className="h-12 w-full rounded-xl" />
          </li>
        ))}
      </ul>
    )
  }

  if (members.data.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-foreground/20 bg-background px-4 py-10 text-center">
        <p className="text-sm font-semibold text-foreground">
          {ROLE.members.empty}
        </p>
        <p className="text-sm text-muted-foreground">{ROLE.members.emptyHint}</p>
      </div>
    )
  }

  return (
    <ul className="flex flex-col gap-2">
      {members.data.map((member) => (
        <li
          key={member.id}
          className="flex items-center gap-3 rounded-xl border border-foreground/12 bg-background px-3 py-2.5"
        >
          <Avatar className="size-9">
            <AvatarFallback className="bg-primary/16 text-xs text-gold">
              {toInitials(member)}
            </AvatarFallback>
          </Avatar>
          <span className="text-sm font-medium text-foreground">
            {toFullName(member)}
          </span>
        </li>
      ))}
    </ul>
  )
}
