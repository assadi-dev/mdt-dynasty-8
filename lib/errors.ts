// Erreurs d'accès levées par les services métier et interprétées par les pages,
// server actions et route handlers (redirection, 401, 403).

export class UnauthenticatedError extends Error {
  readonly code = "UNAUTHENTICATED"
  constructor() {
    super("Authentification requise.")
  }
}

export class PasswordChangeRequiredError extends Error {
  readonly code = "PASSWORD_CHANGE_REQUIRED"
  constructor() {
    super("Le mot de passe doit être changé avant de continuer.")
  }
}

export class ForbiddenError extends Error {
  readonly code = "FORBIDDEN"
  constructor(readonly permission: string) {
    super(`Permission manquante : ${permission}.`)
  }
}
