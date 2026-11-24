import { createMcpTokenSchema } from "./schema"

// Chaque fonction rend le résultat brut de `safeParse` : c'est `services.ts` qui décide quoi en faire.
export const mcpValidator = {
  validateCreateToken: (data: unknown) => createMcpTokenSchema.safeParse(data),
}
