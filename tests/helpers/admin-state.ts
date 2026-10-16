import { test, type APIRequestContext } from "@playwright/test"

// L'app a deux états selon la base :
//   - aucun compte Admin : tout `(public)` renvoie vers `/creer-admin` ;
//   - au moins un Admin   : `/creer-admin` renvoie vers `/connexion`.
// Les tests e2e tournent sur la base de dev, dont l'état n'est pas le leur à fixer : on le
// lit (un GET sans suivre la redirection) et on saute ce qui ne s'applique pas.
export async function adminAccountExists(
  request: APIRequestContext
): Promise<boolean> {
  const response = await request.get("/creer-admin", { maxRedirects: 0 })
  return response.status() >= 300 && response.status() < 400
}

export const NO_ADMIN_REASON =
  "Aucun compte Admin en base : les pages publiques renvoient vers /creer-admin."
export const ADMIN_EXISTS_REASON =
  "Un compte Admin existe : /creer-admin renvoie vers /connexion."

// À appeler au niveau d'un fichier ou d'un `describe` : saute ses tests si l'état de la
// base n'est pas celui attendu.
export function requireAdminAccount(expected: boolean) {
  test.beforeEach(async ({ request }) => {
    test.skip(
      (await adminAccountExists(request)) !== expected,
      expected ? NO_ADMIN_REASON : ADMIN_EXISTS_REASON
    )
  })
}
