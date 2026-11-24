import type {
  ClearDatabaseDto,
  ClearDatabaseResult,
  DatabaseInfo,
} from "../dto/schema"

export type DatabaseServices = {
  // `database:read` (sur option : le rôle système l'a). La base connectée et le sort des comptes dans un vidage : ce qu'il faut savoir avant de
  // confirmer. Lève UnauthenticatedError, ForbiddenError.
  describe(): Promise<DatabaseInfo>

  // `database:truncate` (sur option : le rôle système l'a, tout autre rôle seulement si un administrateur la lui a accordée). **Vide la base de
  // données**, sans retour possible : toutes les données, sauf les **comptes des employés système** (compte de connexion, fiche d'employé,
  // photo) et les **réglages** de l'agence (rôles et permissions, marges, taxes, secteurs, types et catégories de biens). Le journal d'audit
  // est vidé aussi : sa première ligne dit ce vidage. Un appelant qui n'est pas système perd son propre compte avec les autres. La
  // confirmation (`dto.confirm`) est le nom de la base connectée. Le stockage S3 n'est pas touché. Lève UnauthenticatedError, ForbiddenError,
  // ValidationError, BadRequest (confirmation qui n'est pas le nom de la base : le message dit laquelle) et Conflict (aucun compte système).
  clear(dto: ClearDatabaseDto): Promise<ClearDatabaseResult>

  // `database:truncate`, comme `clear` (même confirmation, mêmes erreurs, même journal). **Garde en plus le catalogue** : les biens avec leurs
  // photos (leurs médias), la galerie de l'accueil et les biens d'exception — avec les catégories, les types de biens, les marges, les taxes
  // et les secteurs, que `clear` garde déjà. Vide le reste : clients, locations et ventes (et leur suivi), décorateurs, employés et comptes qui ne
  // sont pas système, favoris, documents, autres médias, et le journal d'audit (sa première ligne dit ce vidage). Pour reprendre les clients, les
  // employés et les locations et ventes sans refaire les biens.
  clearKeepingCatalog(dto: ClearDatabaseDto): Promise<ClearDatabaseResult>
}
