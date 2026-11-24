import type { ClearDatabaseResult, TruncateScope } from "../dto/schema"

export interface IDatabaseReadRepository {
  // Le nom de la base à laquelle l'application est connectée (`select current_database()`).
  currentName(): Promise<string>
  // Les comptes de connexion : combien portent le rôle système (ils survivent à un vidage), combien en tout.
  countAccounts(): Promise<{ system: number; total: number }>
}

// Ce que le repository rend d'un vidage : le résultat sans le nom de la base (que le service connaît).
export type TruncateOutcome = Omit<ClearDatabaseResult, "database" | "scope">

export interface IDatabaseWriteRepository {
  // Vide la base **dans une seule transaction SQL** : tout part ou rien (une panne ne laisse jamais une base à moitié vidée). Les tables
  // du plan du mode (`repositories/truncate-plan.ts`) : vidées en entier (TRUNCATE, sans CASCADE), filtrées (les comptes système, leurs fiches
  // d'employés et leurs photos restent), conservées (les réglages ; avec `catalog`, les biens aussi, leurs photos et leurs sélections). Rend
  // `null`, sans rien écrire, quand aucun compte système n'existe : on ne vide jamais une base dont plus personne ne pourrait se connecter.
  truncate(scope: TruncateScope): Promise<TruncateOutcome | null>
}
