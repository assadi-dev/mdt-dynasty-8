import { z } from "zod"

import { RoleSchema } from "@/features/roles/dto/schema"

export const LOGIN_DOMAIN = "@dynasty8.us"

export const CurrentUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  mustChangePassword: z.boolean(),
  role: RoleSchema.nullable(),
})

export type CurrentUser = z.infer<typeof CurrentUserSchema>

export const bootstrapAdminSchema = z.object({
  name: z.string().trim().min(1),
  email: z
    .email()
    .toLowerCase()
    .refine((email) => email.endsWith(LOGIN_DOMAIN), {
      message: `L'identifiant doit se terminer par ${LOGIN_DOMAIN}.`,
    }),
  // Absent : un mot de passe temporaire est généré et le changement est forcé.
  password: z.string().min(12).optional(),
})

export type BootstrapAdminDto = z.infer<typeof bootstrapAdminSchema>
