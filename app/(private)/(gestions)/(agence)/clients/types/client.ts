import type { UpdateClientDto } from "@/features/clients/dto/schema"

// Ce que `updateClientApi` reçoit : l'id part dans l'URL, le reste dans le corps.
export type UpdateClientInput = UpdateClientDto & { id: string }
