// Les rôles créés par le seed (`RolesServicesImpl.seedDefaults`, `pnpm db:seed`), du plus haut rang
// au plus bas. Leurs permissions de départ sont dans `features/roles/services.ts`.
//  - Admin : le seul rôle système, il reçoit tout le catalogue ;
//  - Patron, Manageur et Employé : rôles par défaut, gérés selon le rang comme tout rôle (nom intouchable : le seed les retrouve par leur nom).
// Manageur est juste sous le Patron (rang 2) ; Employé est le grade d'entrée, juste dessous (rang 3).
export const DEFAULT_ROLES = {
  admin: { name: "Admin", level: 0, kind: "system" },
  patron: { name: "Patron", level: 1, kind: "default" },
  manager: { name: "Manageur", level: 2, kind: "default" },
  employee: { name: "Employé", level: 3, kind: "default" },
} as const

export type DefaultRoleKey = keyof typeof DEFAULT_ROLES
