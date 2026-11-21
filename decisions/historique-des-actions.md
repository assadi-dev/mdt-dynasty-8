# Historique des actions (journal d'audit)

Décidé, **rien codé, aucune migration** · 19/11/2026, maquette Open Design le 20/11/2026 (`maquette/decisions/bo-journal-audit.md`, à valider) · branche `feat/historique-des-actions` · futur `features/audit/`, `database/drizzle/schemas/audit-logs.ts`, page `/admin/audit-logs`, onglet « Mes activités » de `/profil`

## Décision

Un seul journal, deux usages : l'onglet **« Mes activités »** de « Mon profil » (les actions de l'employé connecté) et la page
**« Journal d'audit »** du back-office (les actions de l'agence). Aujourd'hui l'onglet lit un mock (`features/audit/mocks/activities.ts`)
et la page est un placeholder (`app/(private)/admin/audit-logs/`) ; rien n'écrit dans le journal (`profil.md`, « Points ouverts »).

### Auteur

- L'auteur d'une action est la **fiche employé** (`employees.id`), pas le compte (`user.id`) : la fiche survit à un compte supprimé (elle est
  archivée), l'historique garde donc son auteur — même choix que `transactions.sellerId`. Null pour une action sans employé (seed, reprise de la V1).

### Permissions (ressource `audit-log`)

| Action | Qui | Sens |
|---|---|---|
| `audit-log:read` | tout rôle qui doit voir sa trace | **ses propres actions** (le profil) |
| `audit-log:read-all` | le rôle système ; **le Patron** | **tout le journal**, sans filtre de rang, sans masquage |
| `audit-log:export` | le Patron (par son contrôle total) | exporter le journal |
| `audit-log:delete`, `purge`, `restore` | **le rôle système seulement** (`SYSTEM_ONLY_PERMISSIONS`) | supprimer, purger, **restaurer une donnée supprimée** ; ouvrir la restauration au Patron plus tard = retirer `restore` de cette liste |

- **Service dédié pour le profil** : `listMyActivities` / `getMyActivitySummary` renvoient **toujours** les actions de la fiche de la session
  (jamais un identifiant venu de la requête), **même si le rôle a `read-all`**. La page admin lit par un autre service (`collections`, `read-all`).
- Ce qui a été repéré dans le code et qui explique les noms : `RolesServicesImpl.withImpliedRead` coche `resource:read` dès qu'une action de la
  ressource est cochée → `read` doit être la permission **de base** (les siennes), comme `dashboard:read` / `dashboard:read-team-stats`, sinon cocher
  « voir les siennes » donnerait « voir celles des autres » ; la clé est découpée sur `:` (`permission.split(":")[0]`), donc ni `read:self`, ni
  `read:all` : `read-all`. Le contrôle total d'un rôle (`audit-log:*`) se déplie sans les actions réservées au système : le Patron n'obtient donc ni
  `delete`, ni `purge`, ni `restore`.
- Écart avec la règle actuelle « chacun voit les siennes » (stats) : voir son journal devient une permission. Le seed l'accorde aux rôles par défaut
  (Patron par son contrôle total, Manageur, Employé) ; **les rôles personnalisés existants** ne l'ont pas → cf. « Points ouverts ».

### Ce qu'une ligne contient

- Colonnes prévues : `actorId` (→ `employees.id`), `action` (clé du catalogue, ex. `client.updated`), `resource`, `category`, `targetId` (copie de
  l'identifiant, **sans clé étrangère** : la cible peut être supprimée), `targetLabel` (le nom de la cible **à l'instant de l'action**, jamais relu),
  `data` (jsonb), `createdAt`, plus un contexte (appareil des connexions). Table en **écriture seule** : ni `updatedAt`, ni suppression douce.
- **`data` selon l'action** :
  - **création** : `{ input }`, les champs saisis ;
  - **modification** : `{ changes: [{ field, from, to }] }`, l'**ancienne et la nouvelle valeur** de **chaque propriété qui a changé** ;
  - **suppression** : un instantané de l'élément (pour l'affichage ; la restauration lève la suppression douce, elle ne recrée rien depuis lui).
- **Catalogue d'audit défini dans le code** (comme celui des permissions) : par ressource, les champs audités, avec leur libellé français, leur nature
  (texte, nombre, argent, booléen, référence, riche, liste). Il sert à calculer le diff, à écrire les phrases (« Prix et description mis à jour ») et à
  nommer les colonnes de la page admin. **Les textes affichés ne sont pas stockés** : ils se calculent à la lecture, une reformulation vaut aussi
  pour l'historique.
- **Liste blanche de champs par ressource**, jamais un dump du DTO. **Jamais de secret** (mot de passe, jeton). Tout le reste est stocké **en clair**,
  **IBAN compris** : ce n'est pas une donnée bancaire (décision du 19/11/2026), donc pas de niveau « sensible », pas de masquage, pas de `read-sensitive`.
- **Photos** : les **données brutes** seulement (id du média, nom du fichier, ajoutées / retirées), jamais le contenu du fichier.
- **Catégories à deux niveaux** : `category` (grandes familles, une **colonne** pour filtrer en SQL : **vente, location, bien, client, compte, équipe, agence** — « équipe » :
  employés, comptes, rôles, suspensions ; « agence » : secteurs, marges, taxes, décorateurs, galerie ; liste arrêtée par la maquette du 20/11/2026, qui remplace
  « équipe, accès, sécurité ») et `resource` + `action` (filtre fin). Le profil n'affiche qu'un sous-ensemble des catégories ; chaque page prend
  ce dont elle a besoin. Le mapping action → catégorie est dans le catalogue ; une transaction est « vente » ou « location » selon son mode.

### Écriture

- **Best-effort, après l'action, hors transaction SQL** : l'échec du journal est consigné (`console.error`) et **ne fait jamais échouer l'action**
  (une vente ne tombe pas parce qu'une ligne d'audit n'a pas pu s'écrire). Contrepartie assumée : une ligne peut manquer.
- **L'« ancien » vient d'une lecture avant la mise à jour** (`clients.update` n'en fait aucune aujourd'hui, `properties` si). Hors transaction, deux
  éditions simultanées peuvent donner un ancien erroné : risque accepté. La seule alternative (lecture + écriture + journal dans une même transaction)
  serait une nouvelle exception à `convention-code-metier.md` §0.
- **Une ligne par élément**, y compris pour les actions groupées (chacune avec son avant / après) : l'historique d'une fiche (onglet « Historique » d'un
  client ou d'un bien, plus tard) se lit par un index sur la cible.
- Les autres features écrivent par **`AuditServicesImpl.record` / `recordMany`**, avec `currentUser.employeeId` comme auteur ; le service d'audit
  n'importe pas les features.

### Restauration

- **Chaque feature expose sa propre `restore(id)` et `restoreMany(ids)`**, qui exigent `audit-log:restore` (système seulement). Le journal appelle la
  route de la feature ; il n'écrit jamais dans la table d'une autre feature (pas de cycle d'imports : les features appellent déjà `audit`).
- **Restaurer = lever la suppression douce** (`deletedAt` → `null`). Contrat des actions groupées (`convention-api.md` §4.1) : `POST /api/v1/client/[id]/restore`
  et `POST /api/v1/clients/restore` `{ ids }` → `{ success, fail }`, avec une raison par échec ; la permission est vérifiée une fois.
- **Une ligne `*.restored` par élément restauré.** L'interface n'affiche « Restaurer » que si la dernière ligne de la cible est une suppression : une
  ligne déjà restaurée, ou supprimée de nouveau, ne propose pas de faux bouton.
- **Zones et types** (index d'unicité sur le nom des lignes actives) : `restoreMany` traite les éléments **un par un** (`convention-code-metier.md` §8,
  exception des actions qui ne sont pas une seule requête SQL) ; un nom repris entre-temps est la raison de l'échec de cet élément, pas celle du lot.
- **Sélection mixte dans le journal** : la page regroupe par ressource, envoie une requête par ressource, fusionne les résultats en un seul toast
  (succès / partiel / échec) et envoie les **parents d'abord** (clients et biens, puis transactions).
- Le catalogue d'audit déclare dès le départ si une ressource est **restaurable**. Non restaurables : un compte supprimé (la ligne `user` a disparu),
  une fiche anonymisée. À gérer en conflit (409 avec message) : un bien dont les photos ont dépassé les 30 jours de restauration, une transaction dont la
  ligne de `transaction_stats` doit être recréée par sa règle de suivi.

### Page admin : détail en fenêtre, pas en aside (20/11/2026)

- **Le détail d'une ligne s'ouvre dans une fenêtre à corps scrollable** (en-tête et pied fixes), **pas dans un panneau latéral** : choix de l'utilisateur, parce que le
  journal doit être **consultable en responsive sur mobile** et qu'un aside est désactivé sous `sm` (comme Employés et Décorateurs). La fenêtre passe par
  `useModalController` (`<Nom>Modal` dans `components/modal/`, aucun `detail/`) et se pose en **feuille du bas** sous `sm` (`MOBILE_SHEET_CLASS`, `decisions/modales.md`).
- Le contenu suit la forme de `data` : modification → ancien / nouveau par champ (texte riche : « contenu modifié », sans les textes ; photos : données brutes) ; création → la
  saisie ; suppression → l'instantané et « Restaurer » (rôle système) ; lot → la liste des éléments.
- **Filtres de la page admin** (21/11/2026) : la **catégorie** est un `select` (pas de puces), la **période** reprend **le sélecteur du tableau de bord** (calendrier de plage et périodes prédéfinies), **« Cette semaine » par
  défaut** (lundi à aujourd'hui), sur la date de l'action. À l'implémentation, `DashboardPeriodPicker` se **promeut dans `components/shared/`** (textes en paramètres), pas de copie. Le profil garde son `select` de période
  (7 / 30 / 90 jours) et ses puces : c'est un autre écran.
- **Mobile** : sous `md`, le tableau devient un **fil de cartes regroupées par jour** (le gabarit de « Mes activités », avec l'auteur en plus). La page admin exige `audit-log:read-all` ;
  l'onglet du profil, `audit-log:read`. Détail des trames : `maquette/decisions/bo-journal-audit.md`.

### Profil : indicateurs

- Les indicateurs de « Mes activités » (ventes, locations, biens ajoutés, clients suivis) se **calculent sur les tables métier** (`transactions`…), pas
  sur le journal : l'historique de la V1, repris sans passer par le journal, y compte. Seul le **fil d'activité** vient du journal. *(Retenu par défaut,
  voir les points ouverts.)*

## Pourquoi

- Fiche plutôt que compte : un compte supprimé disparaît de la base, la fiche reste (cf. `profil.md`, « Pourquoi »).
- Best-effort : un journal qui peut faire échouer une vente est pire que le risque d'une ligne manquante, pour un volume faible.
- Ancien / nouveau et saisie : c'est ce qui rend un audit utile (qui a changé quel prix) ; la liste blanche et « jamais de secret » en bornent le risque.
- Restauration par feature : la logique de rétablissement (conflits d'unicité, parents supprimés, suivi des revenus) appartient à la feature qui
  connaît ses règles ; l'audit ne fait que proposer le point d'entrée.
- Pas de masquage : sans donnée bancaire ni secret à protéger, un niveau « sensible » ajouterait de la complexité sans rien protéger.

## Ordre de livraison

1. **Socle** : table, catalogue d'audit, service d'écriture, tests. **La migration n'est générée (`pnpm db:generate`) qu'à la demande explicite.**
2. **Profil réel** : `listMyActivities` / `getMyActivitySummary` lisent la base, le mock disparaît.
3. **Instrumentation** feature par feature : comptes (connexion, mot de passe, e-mail, déconnexion, suppression), clients, biens, transactions, puis le reste.
4. **Permissions** : `read-all`, actions réservées au système, seed des rôles par défaut.
5. **Page admin** : maquette Open Design faite le 20/11/2026 (à valider), puis la page.
6. **Restauration** : `restore` / `restoreMany` par feature, bouton et sélection multiple dans le journal.

## Points ouverts

- **`batchId`** *(proposé, sans réponse)* : une colonne facultative partagée par les lignes d'une même action groupée, pour afficher « 12 biens supprimés »
  en un bloc et restaurer tout le lot en un clic.
- **Rôles personnalisés existants** *(proposé, sans réponse)* : leur accorder `audit-log:read` une fois par un script de seed (ma préférence : voir sa
  propre trace n'est pas un privilège), ou laisser l'Admin le cocher à la main.
- **Description d'un bien** (document TipTap sans limite) *(proposé, sans réponse)* : stocker seulement « modifiée », pas l'avant / après du contenu,
  qui doublerait le poids à chaque édition.
- **Références** (type, catégorie, secteur, client) *(proposé, sans objection)* : stocker `{ id, label }` figé pour que le journal reste lisible après
  un renommage.
- **Restauration hors du premier lot** *(proposé, sans objection)*.
- Connexions : échecs de connexion, adresse IP et navigateur conservés ou non — non tranché.
- Rétention : purge par ancienneté (`purge`) — durée non tranchée.
- Anonymisation d'un employé ou d'un client : l'ancien / nouveau et l'instantané contiennent leurs données ; non tranché (n'existe pas encore pour les clients).
- Maquette de la page admin : dessinée (liste, sélection, détail, restauration, mobile), **à valider** ; non dessinés : états chargement / vide / erreur, feuille de filtres et mode
  sélection du mobile ; format de l'export non tranché.
