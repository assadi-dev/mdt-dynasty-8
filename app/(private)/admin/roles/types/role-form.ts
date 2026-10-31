import { z } from "zod"

import { ROLE } from "@/constants/role"
import { createRoleSchema } from "@/features/roles/dto/schema"

// Le formulaire de création reprend le schéma de la feature (une seule source de vérité avec l'API) et
// n'y ajoute que le « Point de départ », qui n'existe pas côté API : « Partir de zéro » n'envoie pas de
// `copyFromRoleId`. « Copier un rôle » exige d'en choisir un.
export const ROLE_STARTS = ["zero", "copy"] as const

export const roleFormSchema = createRoleSchema
  .extend({ start: z.enum(ROLE_STARTS) })
  .refine((value) => value.start === "zero" || Boolean(value.copyFromRoleId), {
    path: ["copyFromRoleId"],
    message: ROLE.form.copyRequired,
  })

export type RoleStart = (typeof ROLE_STARTS)[number]
export type RoleFormValues = z.infer<typeof roleFormSchema>
