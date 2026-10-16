import type { Permission } from "@/features/roles/entities/permissions"

import type { BootstrapAdminDto, CurrentUser } from "../dto/schema"

export type AccountsServices = {
  // null si pas de session, compte archivé ou bloqué.
  getCurrentUser(): Promise<CurrentUser | null>
  // Lève UnauthenticatedError ou PasswordChangeRequiredError.
  requireUser(): Promise<CurrentUser>
  // Lève en plus ForbiddenError si la permission manque.
  requirePermission(permission: Permission): Promise<CurrentUser>
  // Crée le premier Admin ; refuse s'il en existe déjà un (pas de contournement du RBAC).
  bootstrapAdmin(
    dto: BootstrapAdminDto
  ): Promise<{ email: string; temporaryPassword: string | null }>
}
