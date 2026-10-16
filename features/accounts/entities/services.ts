import type { Permission } from "@/features/roles/entities/permissions"

import type { BootstrapAdminDto, CurrentUser } from "../dto/schema"

export type AccountsServices = {
  // null si pas de session, compte archivé ou bloqué.
  getCurrentUser(): Promise<CurrentUser | null>
  // Lève UnauthenticatedError ou PasswordChangeRequiredError.
  requireUser(): Promise<CurrentUser>
  // Lève en plus ForbiddenError si la permission manque.
  requirePermission(permission: Permission): Promise<CurrentUser>
  // Un compte Admin (rôle `system`) existe-t-il ? Public : appelé avant toute connexion,
  // il ne renvoie qu'un booléen. Faux = l'application n'est pas encore initialisée.
  hasAdminAccount(): Promise<boolean>
  // Crée le premier Admin ; refuse s'il en existe déjà un (pas de contournement du RBAC).
  bootstrapAdmin(
    dto: BootstrapAdminDto
  ): Promise<{ email: string; temporaryPassword: string | null }>
}
