"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useForm, useWatch } from "react-hook-form"

import type { RoleListItem } from "@/features/roles/dto/schema"

import { toPositionOptions } from "../services/roles.utils"
import { roleFormSchema, type RoleFormValues } from "../types/role-form"
import { useRoleMutation } from "./use-role-mutation"

// Le formulaire de création d'un rôle (et de duplication : `copyFrom` présélectionne « Copier un
// rôle »). Le toast part de la mutation ; la fenêtre ne se ferme qu'à la réussite (`onSuccess`) : en cas
// d'échec, la saisie reste.
export function useRoleForm({
  roles,
  actorLevel,
  copyFrom,
  onSuccess,
}: {
  roles: RoleListItem[]
  actorLevel: number
  copyFrom?: RoleListItem
  onSuccess: (role: RoleListItem) => void
}) {
  const { create } = useRoleMutation()
  const positions = toPositionOptions(roles, actorLevel)

  // Un rôle se place sous le sien. Par défaut en bas de la liste, ou juste sous le rôle copié.
  const defaultAfter =
    positions.find((position) => position.value === copyFrom?.id) ??
    positions.at(-1)

  const form = useForm<RoleFormValues>({
    resolver: zodResolver(roleFormSchema),
    defaultValues: {
      name: "",
      afterRoleId: defaultAfter?.value ?? "",
      start: copyFrom ? "copy" : "zero",
      copyFromRoleId: copyFrom?.id,
    },
  })

  // « Partir de zéro » n'envoie pas de rôle à copier (cf. `onSubmit`) ; le choix du rôle ne s'affiche
  // que pour « Copier un rôle ».
  const start = useWatch({ control: form.control, name: "start" })

  const onSubmit = form.handleSubmit(({ start: from, ...dto }) => {
    create.mutate(
      {
        ...dto,
        copyFromRoleId: from === "copy" ? dto.copyFromRoleId : undefined,
      },
      { onSuccess }
    )
  })

  return {
    form,
    onSubmit,
    isPending: create.isPending,
    positions,
    start,
  }
}
