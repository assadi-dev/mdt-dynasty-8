"use client"

import { useEffect } from "react"

import { Reveal, RevealItem } from "@/components/shared/Motion/reveal"
import { Skeleton } from "@/components/ui/skeleton"
import type { RoleListItem } from "@/features/roles/dto/schema"

import { useCreateRoleModal } from "../hooks/use-create-role-modal"
import { useDeleteRoleModal } from "../hooks/use-delete-role-modal"
import { useFetchRoleCollection } from "../hooks/use-fetch-role-collection"
import { useRoleEditor } from "../hooks/use-role-editor"
import { useSelectedRole } from "../hooks/use-selected-role"
import type { RoleAbilities } from "../types/role"
import { RolesPanel } from "./card/roles-panel"
import { RoleEditor } from "./detail/role-editor"

// La page « Rôles & permissions » (maquettes `tKGJU`, `HJ6gZ`, `W77BxV`, `Y4iBl`, `zPHTN`, `YylCe`) :
// le panneau des rôles par rang à gauche, l'éditeur du rôle choisi à droite (`?role=<id>`), branchés
// sur `GET /api/v1/roles`. Les modifications d'un rôle attendent « Enregistrer le rôle » ; un brouillon
// par rôle survit quand on parcourt la liste, et la page prévient avant d'être quittée avec des
// modifications non enregistrées. « Créer un rôle » et « Dupliquer » partagent la même fenêtre ;
// « Supprimer » (Admin seulement) ouvre une confirmation qui réaffecte les membres.
export function RolesPageClient({ abilities }: { abilities: RoleAbilities }) {
  const roles = useFetchRoleCollection()
  const { selected, select } = useSelectedRole(roles.data)
  const editor = useRoleEditor(selected, abilities.grantable)
  const openCreate = useCreateRoleModal()
  const openDelete = useDeleteRoleModal()
  const list = roles.data ?? []

  // Fermer l'onglet avec des modifications en attente : le navigateur demande confirmation.
  useEffect(() => {
    if (!editor.isDirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [editor.isDirty])

  const create = (copyFrom?: RoleListItem) =>
    openCreate({
      roles: list,
      actorLevel: abilities.actorLevel,
      copyFrom,
      onCreated: (role) => select(role.id),
    })

  return (
    <Reveal className="flex flex-col gap-5">
      <RevealItem className="grid items-start gap-5 lg:grid-cols-[340px_minmax(0,1fr)]">
        <RolesPanel
          roles={roles.data}
          isPending={roles.isPending}
          isError={roles.isError}
          onRetry={() => roles.refetch()}
          selectedId={selected?.id}
          onSelect={select}
          canCreate={abilities.canCreate}
          onCreate={() => create()}
        />
        {selected ? (
          <RoleEditor
            key={selected.id}
            role={selected}
            abilities={abilities}
            editor={editor}
            onDuplicate={() => create(selected)}
            onDelete={() => openDelete({ role: selected, roles: list })}
          />
        ) : roles.isPending ? (
          <Skeleton className="h-[34rem] w-full rounded-2xl" />
        ) : null}
      </RevealItem>
    </Reveal>
  )
}
