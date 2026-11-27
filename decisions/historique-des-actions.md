# Historique des actions (journal d'audit)

Décidé le 19/11/2026, maquette Open Design le 20/11/2026 (`maquette/decisions/bo-journal-audit.md`, à valider). **Fait le 21/11/2026 : la table `audit_logs` (`database/drizzle/schemas/audit-logs.ts`) et sa migration `0036_audit_logs.sql`, pas encore appliquée à une base**, puis **le catalogue d'audit, le service d'écriture (`record`, `recordMany`, `changes`, `values`) et les paramètres de la liste** (même jour). Rien n'écrit encore dans le journal (aucune feature n'est instrumentée), la lecture et le profil restent simulés. Branche `feat/historique-des-actions` · à venir `features/audit/`, page `/admin/audit-logs`, onglet « Mes activités » de `/profil`

## Décision

Un seul journal, deux usages : l'onglet **« Mes activités »** de « Mon profil » (les actions de l'employé connecté) et la page
**« Journal d'audit »** du back-office (les actions de l'agence). Aujourd'hui l'onglet lit un mock (`features/audit/mocks/activities.ts`)
et la page est un placeholder (`app/(private)/admin/audit-logs/`) ; rien n'écrit dans le journal (`profil.md`, « Points ouverts »).

### Auteur

- L'auteur d'une action est la **fiche employé** (`employees.id`), pas le compte (`user.id`) : la fiche survit à un compte supprimé (elle est
  archivée), l'historique garde donc son auteur — même choix que `transactions.sellerId`. Null pour une action sans employé (seed). **La reprise de la V1** (24/11/2026, cf. `reprise-des-biens-v1.md`) écrit les lignes de ce qu'elle reprend, à la **date de création de la V1** : l'auteur des locations et ventes est leur **vendeur** ; celui des biens, des décorateurs et des employés est **la session connectée** (l'administrateur qui lance l'import).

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

- **Colonnes** (ce qu'on filtre, trie ou joint) : `authorId` (→ `employees.id`), `action` (clé du catalogue, ex. `client.updated`), `resource`, `category`, `targetId` (copie de
  l'identifiant, **sans clé étrangère** : la cible peut être supprimée), `targetLabel` (le nom de la cible **à l'instant de l'action**, jamais relu), **`searchText`**
  (décidé le 21/11/2026, voir plus bas), `batchId` (décidé le 21/11/2026, voir « Écriture »), `createdAt` et **`data`** (jsonb, le détail). Table en **écriture seule** : ni `updatedAt`, ni suppression douce.
- **`data` : un JSON pour le détail** (suggestion de l'utilisateur, 21/11/2026 ; forme proposée le même jour, sans objection). Jamais interrogé en SQL, seulement affiché. Il porte un
  numéro de version `v`, et sa forme dépend de l'action (le catalogue la déduit de l'action : **pas de champ `kind` stocké**) :
  - **création** : `{ v, input, context }`, les champs saisis ;
  - **modification** : `{ v, changes, context }` ; `changes` liste **chaque propriété qui a changé** : `{ field, from, to }` (l'**ancienne et la nouvelle valeur**), `{ field, chars: { from, to }, removed, added }`
    pour un texte riche (les blocs retirés et ajoutés), `{ field, added: [{ id, name }], removed: [{ id, name }] }` pour une liste (photos : données brutes) ;
  - **suppression** : `{ v, snapshot }`, un instantané de l'élément (pour l'affichage ; la restauration lève la suppression douce, elle ne recrée rien depuis lui) ;
  - **événement sans champ** (connexion, mot de passe) : `{ v, context }` ; **restauration** : `{ v, context: { deletedEntryId } }`, qui relie la ligne à la suppression d'origine ;
  - `context` : ce qui sert à l'affichage et à la catégorie sans faire partie du changement (mode d'une transaction, total calculé par le serveur, secteur, appareil d'une connexion).
- **Valeur stockée selon la nature du champ** : texte, nombre, booléen, date (ISO), montant → la valeur brute ; énumération (statut d'une vente) → le **code** (le libellé vient du catalogue) ;
  **référence** (type, client, secteur) → `{ id, label }` **figé**, pour que le journal reste lisible après un renommage ; texte riche → ses blocs retirés et ajoutés (ci-dessous) ; liste → les ids et noms ajoutés / retirés.
  **Aucune limite de longueur** (décidé le 21/11/2026) : ni sur `data`, ni sur ses propriétés, ni sur `searchText`.
  **Texte riche (la description d'un bien, un document TipTap en base)** — **option C retenue le 21/11/2026** (le surlignage de mots, C+, est écarté) : l'entrée de `changes` est
  `{ field: "description", chars: { from, to }, removed: [bloc…], added: [bloc…] }`, soit l'ampleur (le compte du texte lu, sans la syntaxe Markdown, comme le compteur du formulaire), puis les **blocs retirés et ajoutés**.
  Un bloc est un paragraphe, un titre ou un élément de liste, **en Markdown** ; les blocs inchangés ne figurent pas. Le journal ne voit que du Markdown, jamais le JSON TipTap (l'app échange du Markdown, `services.ts` convertit :
  `docToMarkdown` / `markdownToDoc`). Le serveur compare le Markdown de l'ancien document (`docToMarkdown`) à celui du nouveau passé par le même aller-retour que l'écriture (`docToMarkdown(markdownToDoc(reçu))`) : enregistrer
  sans rien modifier ne produit pas de faux changement dû à la normalisation, et **rien n'est écrit** sans différence. La comparaison de blocs est une fonction pure (plus longue sous-suite commune), sans nouvelle dépendance.
  **À la création et dans l'instantané d'une suppression**, un champ riche est son **Markdown en entier** (une chaîne) ; la nature « riche » vient du catalogue, le nombre de caractères se calcule à l'affichage.
  Exemple, la modification d'un bien de la maquette :

  ```json
  {
    "v": 1,
    "changes": [
      { "field": "name", "from": "Duplex Mirror Pk", "to": "Duplex Mirror Park" },
      { "field": "salePrice", "from": 1200000, "to": 1250000 },
      { "field": "propertyTypeId",
        "from": { "id": "…", "label": "Appartement" }, "to": { "id": "…", "label": "Duplex" } },
      { "field": "description", "chars": { "from": 412, "to": 538 },
        "removed": ["Villa moderne avec vue sur la mer, deux chambres."],
        "added": ["Villa moderne de 320 m² avec vue sur la mer, **trois chambres** et piscine.", "## Équipements"] },
      { "field": "photos",
        "added": [{ "id": "…", "name": "salon-01.jpg" }],
        "removed": [{ "id": "…", "name": "facade-2019.jpg" }] }
    ],
    "context": { "commercialMode": "both" }
  }
  ```

- **Calcul du diff** : une fonction pure et testée compare l'avant et l'après sur les seuls champs du catalogue, après normalisation (espaces retirés, `""` devient `null`). **Rien n'est écrit quand rien n'a
  changé** (une modification identique ne crée aucune ligne).
- **Lecture** : le service ne renvoie **jamais le JSON brut** mais une vue calculée (libellé du champ pris dans le catalogue, avant, après), qui est ce que la fenêtre de détail affiche. Un champ inconnu ou une
  version `v` inconnue s'affiche avec sa clé brute, sans faire échouer la page.
- **Garde-fous** : un schéma Zod valide la **forme** du JSON à l'écriture ; **aucun plafond de longueur** (décidé le 21/11/2026, comme la description d'un bien, que rien ne borne : `decisions/texte-riche.md`).
  Conséquence : **la liste du journal ne charge pas `data` en entier** (il peut être volumineux) mais seulement ce qu'elle affiche — `data->'context'` et la liste des champs modifiés, par un chemin JSON —, et la fenêtre de détail le charge
  à la demande, par identifiant. Le JSON étant clé par champ, une anonymisation (non tranchée) peut retirer les champs personnels d'une ligne sans toucher au reste.
- **`searchText`** (décidé le 21/11/2026) : une colonne de texte **calculée à l'écriture** (le nom de la cible, les noms des références, l'appareil d'une connexion ; sans casse ni accents). La recherche « Cible, auteur… » de la
  page admin et celle de « Mes activités » font un `ILIKE` dessus, au lieu de viser un chemin du JSON qui change d'une ressource à l'autre. **L'auteur n'y figure pas** : il se cherche par jointure sur sa fiche
  (prénom, nom), qui peut changer ou être anonymisée.
- **Catalogue d'audit défini dans le code** (comme celui des permissions) : par ressource, les champs audités, avec leur libellé français, leur nature
  (texte, nombre, argent, booléen, référence, riche, liste). Il sert à calculer le diff, à écrire les phrases (« Prix et description mis à jour ») et à
  nommer les colonnes de la page admin. **Les textes affichés ne sont pas stockés** : ils se calculent à la lecture, une reformulation vaut aussi
  pour l'historique.
- **Liste blanche de champs par ressource**, jamais un dump du DTO. **Jamais de secret** (mot de passe, jeton). Tout le reste est stocké **en clair**,
  **IBAN compris** : ce n'est pas une donnée bancaire (décision du 19/11/2026), donc pas de niveau « sensible », pas de masquage, pas de `read-sensitive`.
- **Photos** : les **données brutes** seulement (id du média, nom du fichier, ajoutées / retirées), jamais le contenu du fichier.
- **Catégories à deux niveaux** : `category` (grandes familles, une **colonne** pour filtrer en SQL : **vente, location, bien, client, compte, équipe, sécurité, paramètres, agence, privé** — « équipe » :
  fiches des employés, grades, suspensions ; « sécurité » : les rôles et leurs permissions (ajoutée le 22/11/2026 à la demande de l'utilisateur) ; « paramètres » : les secteurs et les marges (ajoutée le 22/11/2026, même demande) ; « agence » : taxes, décorateurs, galerie ; liste arrêtée par la maquette du 20/11/2026, complétée de « sécurité ») et `resource` + `action` (filtre fin). Le profil n'affiche qu'un sous-ensemble des catégories ; chaque page prend
  ce dont elle a besoin. Le mapping action → catégorie est dans le catalogue ; une transaction est « vente » ou « location » selon son mode.

### Écriture

- **Best-effort, après l'action, hors transaction SQL** : l'échec du journal est consigné (`console.error`) et **ne fait jamais échouer l'action**
  (une vente ne tombe pas parce qu'une ligne d'audit n'a pas pu s'écrire). Contrepartie assumée : une ligne peut manquer.
- **L'« ancien » vient d'une lecture avant la mise à jour** (`clients.update` n'en fait aucune aujourd'hui, `properties` si). Hors transaction, deux
  éditions simultanées peuvent donner un ancien erroné : risque accepté. La seule alternative (lecture + écriture + journal dans une même transaction)
  serait une nouvelle exception à `convention-code-metier.md` §0.
- **Une ligne par élément**, y compris pour les actions groupées (chacune avec son avant / après) : l'historique d'une fiche (onglet « Historique » d'un
  client ou d'un bien, plus tard) se lit par un index sur la cible.
- **`batchId`** (décidé le 21/11/2026) : un identifiant (UUID) généré **une fois par action groupée** (`deleteMany`, `declareDeathMany`, `setOnlineMany`…) et partagé par toutes les lignes qu'elle écrit ; vide pour une action
  sur un seul élément. Colonne texte facultative, avec un index. Le service qui traite l'action le génère et le passe à `recordMany`. Il permet à la liste d'afficher « 12 biens supprimés » en **une ligne dépliable**, à la fenêtre de
  détail de lister le lot, et de **restaurer tout un lot d'un clic**. Sans lui, on devinerait le lot par « même auteur, même seconde » (fragile) ; une seule ligne par lot ferait perdre l'avant / après de chaque fiche. Il ne change pas `data`.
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
- **Un lot se restaure d'un clic** : « Restaurer les 3 biens » envoie les ids des lignes de même `batchId` à `restoreMany` de la feature (mêmes règles : une raison par échec, un seul toast).
- **Sélection mixte dans le journal** : la page regroupe par ressource, envoie une requête par ressource, fusionne les résultats en un seul toast
  (succès / partiel / échec) et envoie les **parents d'abord** (clients et biens, puis transactions).
- Le catalogue d'audit déclare dès le départ si une ressource est **restaurable**. Non restaurables : un compte supprimé (la ligne `user` a disparu),
  une fiche anonymisée. À gérer en conflit (409 avec message) : un bien dont les photos ont dépassé les 30 jours de restauration, une transaction dont la
  ligne de `transaction_stats` doit être recréée par sa règle de suivi.

### Catalogue, service d'écriture et paramètres de la liste (21/11/2026)

Faits dans `features/audit/` : `entities/audit-catalog.ts` (le catalogue), `entities/audit-diff.ts` (les fonctions pures), `dto/schema.ts` (`recordAuditSchema`, `listAuditLogsSchema`), `services.ts`, `repositories/write.ts`.

- **Catalogue des actions** : 17 clés — `account.sign-in`, `password-changed`, `email-changed`, `sessions-revoked`, `deleted` ; puis `created`, `updated`, `deleted`, `restored` pour `client`, `property` et `transaction`. Chacune
  dit sa **ressource**, sa **forme** (`event`, `created`, `updated`, `deleted`, `restored` : ce que porte son `data`) et sa **catégorie** (dix familles : vente, location, bien, client, compte, équipe, sécurité, paramètres, agence, privé). Une transaction est rangée en
  « vente » ou « location » selon `data.context.commercialMode`, et **refusée sans mode** plutôt que rangée au hasard. Une ressource ou une action s'ajoute quand la feature qui l'écrit est instrumentée.
- **Champs audités** (la liste blanche) : par ressource, chaque champ a son libellé français, sa **nature** (texte, nombre, montant, booléen, date, énumération, référence, riche, liste, json) et, pour une énumération, le libellé de chaque
  code. Les clés sont celles des DTO. Un test vérifie qu'aucun nom de champ ne ressemble à un secret.
- **Service d'écriture** : `record(event)` et `recordMany(events)` **ne lèvent jamais** (forme invalide ou base qui refuse : consigné par `console.error`, l'action de l'appelant continue). Ni session ni permission : l'appelant a déjà contrôlé
  ses droits et donne l'auteur ; la connexion s'écrit sans session. La forme est vérifiée (une création porte `input`, une modification au moins un changement, une suppression son `snapshot`). La **catégorie vient du catalogue**, jamais de l'appelant ;
  `searchText` est `normalizeSearchText(nom de la cible + searchTerms)` (sans casse ni accents : **la même fonction** servira à normaliser ce que la personne tape). `recordMany` écrit en **une requête** les lignes d'une action groupée et leur
  donne un même `batchId` (généré) dès qu'il y en a plus d'une ; une ligne invalide est écartée, les autres s'écrivent.
- **Fonctions pures pour les features** : `changes(resource, before, after)` (ancien / nouveau de chaque champ qui change, dans l'ordre du catalogue ; **vide si rien n'a changé : on n'écrit alors aucune ligne**) et
  `values(resource, source)` (la saisie ou l'instantané, sans les champs vides). Une référence se compare par son identifiant, une liste par ses identifiants (un changement d'ordre n'est pas une modification), un texte riche par ses blocs de Markdown.
- **Paramètres de la liste du journal** (`listAuditLogsSchema`, pour le futur `GET`) — la pagination commune (`page`, `pageSize` de 1 à 100, 25 par défaut), puis :

  | Paramètre | Sens |
  |---|---|
  | `search` | texte libre, 100 caractères au plus : chaque mot dans le nom de la cible, les noms des références ou l'appareil (`searchText`), ou dans le nom de l'auteur (jointure) |
  | `orderBy` | `createdAt` (**défaut**), `author` (nom puis prénom de l'auteur), `action`, `category`, `targetLabel` |
  | `orderDirection` | `asc` ou `desc` (**défaut `desc`**) : sans rien demander, **la date de création, la plus récente d'abord** |
  | `from`, `to` | la **fourchette de dates** de l'action : des jours `AAAA-MM-JJ`, bornes comprises, à l'heure du serveur ; une borne seule suffit, une borne vide n'en pose pas, `from` ne peut pas suivre `to` |
  | `authorIds` | les auteurs (identifiants de fiche, `a,b` : l'un ou l'autre) |
  | `categories`, `resources`, `actions` | les familles, les ressources et les actions (valeurs du catalogue, séparées par des virgules : l'une ou l'autre) |
  | `targetId` | l'historique d'une fiche (avec `resources`) |
  | `batchId` | les lignes d'une même action groupée |
  | `restorable` | « À restaurer » : les suppressions que rien n'a restaurées depuis ; réservé au rôle système |

  Le sélecteur de période de la page envoie `from` et `to` (« Cette semaine » par défaut) ; l'API sans période rend tout. `dayParam`, le jour `AAAA-MM-JJ`, a été **promu dans `core/params.ts`** (le tableau de bord l'importe maintenant) plutôt
  que dupliqué.
- **Pas encore fait** à ce stade : le repository de lecture et le service qui lit, la route, les permissions et l'instrumentation des features — **faits depuis** (voir « Instrumentation » et « Lecture » ci-dessous).

### Instrumentation des features (22/11/2026)

Le **service de la feature écrit** son journal, après l'écriture réussie, par `AuditServicesImpl.record` / `recordMany` : ni décorateur, ni trigger SQL (ils perdraient l'auteur, les libellés figés et la catégorie), ni bus d'événements. Décidé avec l'utilisateur :

- **L'avant se lit dans le service** (une lecture de plus par modification ou suppression, avec le repository de lecture de la feature) : PostgreSQL 17 ne rend pas l'ancienne ligne d'un `UPDATE … RETURNING`. Une fenêtre de course minuscule entre la lecture et l'écriture est acceptée (journal best-effort).
- **`create`** écrit `*.created` avec `input = values(...)` ; **`update`** écrit `*.updated` avec `changes(avant, saisie)`, et **rien si rien n'a changé** (renvoyer les mêmes valeurs, vider un champ déjà vide) ; **`delete`** écrit `*.deleted` avec l'instantané lu avant.
- **Actions groupées** (`deleteMany`, `declareDeathMany`…) : une lecture groupée (`findByIds`), puis **une ligne par élément réellement traité** (dans l'ordre de la demande), en un `recordMany` qui leur donne un `batchId`. Un élément déjà dans l'état demandé n'est pas une modification : pas de ligne.
- **L'écriture du journal est attendue** (`await`) : `features/` n'importe pas `next/server`, donc pas de `after()` ; le coût est un `INSERT`.
- **Le libellé figé est le nom à la fin de l'action** (« Prénom Nom », `toFullName`) ; le **téléphone** et l'**ancien nom** (en cas de renommage) sont des termes de recherche. Le mapping reste dans une factory privée de `services.ts` (`auditEventFactory`).
- **Auteur** : `currentUser.employeeId` rendu par `requirePermission` ; un compte sans fiche employé écrit quand même, sans auteur.
- **Clients : fait** (`create`, `update`, `delete`, `deleteMany`, `declareDeathMany` ; `ClientsReadRepositoriesImpl.findByIds` ajouté ; tests dans `features/clients/tests/services.test.ts`). **Biens, transactions et comptes : faits** (voir ci-dessous).
- **Biens : faits** (22/11/2026 ; `create`, `update`, `delete`, `deleteMany`, `setAvailableMany`, `setOnlineMany`). Ce que le bien a de particulier :
  - **L'avant d'une modification est déjà lu** par `update` (`current`, `currentPhotos`) : le journal compare le bien entier avant / après (`auditSourceFactory`), pas seulement les champs envoyés. Changer de mode écrit donc aussi le prix que le service remet à 0 (« de 30 000 à rien »).
  - **Références nommées** : le type et la catégorie s'écrivent `{ id, label }`. Les noms viennent de `PropertiesReadRepositoriesImpl.findReferenceNames` (une requête par table, **masqués ou supprimés compris**), pas des services `property-types` / `property-categories` : ceux-ci exigent `property-type:read`, que `property:delete` ne garantit pas. Un nom introuvable laisse l'identifiant tenir lieu de libellé.
  - **Ce qui n'a pas de sens n'est pas écrit** : le prix d'un mode que le bien n'offre pas et une capacité de coffre à 0 valent « rien » (sinon une location afficherait « prix de vente : 0 »).
  - **Description** : son Markdown canonique (`docToMarkdown`) de l'avant et de l'après ; réécrite à l'identique, ce n'est pas un changement. Le résultat est `chars` + blocs retirés / ajoutés, jamais le JSON TipTap.
  - **Photos** : liste `{ id, name }` ; seuls les ajouts et les retraits comptent, **réordonner n'écrit rien**. À la suppression, elles se lisent **après** la suppression avec `uncheckedList` (les photos restent liées au bien supprimé, sans permission à vérifier).
  - **Interrupteurs en masse** (`isAvailable`, `isOnline`) : une ligne par bien dont l'état change ; un bien refusé (sans photo, pour la mise en ligne) ou déjà dans l'état demandé n'en a pas.
  - **La préparation du journal est protégée** (`journal(...)`) : lire des noms ou comparer ne fait jamais échouer une action déjà écrite (une panne est consignée). `create` journalise **hors** du `try` qui défait le bien si les photos échouent.
  - **Termes de recherche** : l'adresse, et l'ancien nom d'un bien renommé. Le type et la catégorie ne sont pas des termes de recherche (ils sont des filtres de la page).
  - `processedRows` (les lignes lues avant une action groupée que l'écriture a traitées, dans l'ordre de la demande) est promu dans `core/processed-rows.ts`, partagé avec les clients.
- **Transactions : faites** (22/11/2026 ; `create`, `update`, `delete`, `deleteMany`). Ce que la location ou vente a de particulier :
  - **Une action par opération, pas par mode** : `transaction.created` / `updated` / `deleted`. La catégorie (**vente** ou **location**) se lit sur `context.commercialMode`, écrit à chaque ligne depuis la transaction ; sans mode, la ligne serait refusée.
  - **Source = la forme que l'app lit** (`Transaction`, via `transactionFactory`) : les taxes d'avant les types de taxe y sont déjà des pourcentages, donc l'avant et l'après se comparent à égalité (pas de faux changement). Les noms (client « Prénom Nom », bien) viennent des jointures que la lecture fait déjà : **aucune requête de noms en plus**, contrairement aux biens.
  - **Références figées** : `clientId` et `propertyId` en `{ id, label }`, `transactionTypeId` avec le **nom de la marge figée** (`margin.name`) ; prix de base, taxes et total sont ceux figés à la création.
  - **Une modification écrit les seuls champs changés** (statut, clés, facture, et depuis le 27/11/2026 la correction du client, du bien, du type, du prix, des taxes et du total, cf. `transactions.md`), et rien si les valeurs sont les mêmes.
  - **Cible et client, à l'ajout seulement** (22/11/2026, comme la maquette : « Vente conclue — Villa Vespucci Beach » puis « Client : Malick Drake ») : pour `transaction.created`, la **cible** figée écrite est le **bien** (son nom), et le client est cherchable (son nom est un terme de recherche, avec le numéro de clé et la facture). **Le « Client : Prénom Nom » n'est pas stocké à part : la liste le lit dans la saisie** (`input.clientId.label`, la référence figée à l'écriture, lue par un chemin JSON `data #>> '{input,clientId,label}'` comme le total ; le détail le lit dans `data`), donc **les lignes d'ajout déjà écrites en profitent aussi**, sans réécrire le journal : pour elles, la vue affiche aussi le bien de la saisie (`input.propertyId.label`) à la place de leur cible « Prénom Nom · Bien » (`auditTargetLabel`). **`transaction.updated` et `transaction.deleted` gardent « Prénom Nom · Bien » comme cible**, sans ligne « Client » (le résumé d'une modification reste la liste des champs modifiés). Reste de la maquette non fait : le secteur du bien (« · Del Perro ») et la durée d'une location (« · 3 mois »).
  - **Auteur** = le vendeur à la création (`employeeId` du compte, que `create` exige déjà) ; une modification ou une suppression par un compte sans fiche écrit sans auteur.
  - `findByIds` ajouté au repository de lecture (jointures de `selectTransactions`), pour les suppressions groupées.
- **Comptes : faits** (22/11/2026 ; les cinq actions du catalogue, `account.*`). Décisions :
  - **Cycle d'imports tranché** : `accounts` appelle le journal (import statique), donc `audit/services.ts` charge `AccountsServicesImpl` **à l'appel** (`requireUser()` privé, `import()` dynamique), comme `roles/` le fait d'`accounts` (`decisions/page-roles.md`). Les autres features importent `audit` statiquement, sans cycle.
  - **Connexion** : `account.sign-in` s'écrit par le hook `databaseHooks.session.create.after` de Better Auth (`lib/auth.ts`), qui charge `accounts/services` à l'appel (ses repositories importent `lib/auth`) et appelle `AccountsServicesImpl.recordSignIn(userId)` : **sans session**, auteur = la fiche du compte (sans fiche : sans auteur), cible = le compte. **Vérifié de bout en bout** sur une base jetable avec le vrai Better Auth : une connexion réussie écrit une ligne, un mauvais mot de passe aucune. Une connexion n'échoue jamais parce que le journal n'a pas pu s'écrire.
  - **Sur son propre compte** (`accounts/`, `selfEventFactory`) : `changeEmail` (`email-changed`), `changeMyPassword` (`password-changed`), `signOutEverywhere` (`sessions-revoked`), `deleteMyAccount` (`deleted`). Le titulaire est l'auteur **et** la cible, **sans libellé** (l'auteur suffit, et le nom d'un compte supprimé ne reste pas figé).
  - **Jeton MCP** (`mcp/`, 24/11/2026) : `account.mcp-token-created` s'écrit quand un employé génère un jeton à son nom (Mon profil › MCP), **après** la signature, sans le jeton ni sa durée ; l'auteur est sa fiche (`null` sans fiche). Cf. `serveur-mcp.md`.
  - **Sur le compte d'un autre** (`employees/`, `accountEventFactory`) : `changePassword` (`password-changed`, `context.temporary = true`), `revokeSessions` / `revokeSessionsMany` / `revokeAllSessions` (`sessions-revoked`) et la suppression d'un employé qui a un compte (`deleted`). L'acteur est l'auteur, la cible est le compte (`userId`), **nommée par sa fiche** (« Prénom Nom », figé : sans lui la ligne ne dit pas de qui il s'agit). `revokeAllSessions` écrit **une ligne par compte déconnecté, en un lot** (`findSignedInAccounts` joint maintenant la fiche).
  - **Jamais d'adresse e-mail (ancienne ou nouvelle), ni de mot de passe** dans le journal : un compte supprimé est anonymisé (identité et login effacés), le journal ne doit pas les garder. Seul l'événement est écrit.
  - **Suppression d'un employé** : `account.deleted` s'écrit dès que le login a disparu, **avant** l'archivage de la fiche, et sort d'un `finally` : si l'archivage échoue ensuite, la suppression du compte est quand même journalisée. Une fiche **sans compte** n'écrit rien (supprimer un employé est un événement d'équipe, catégorie hors catalogue pour l'instant, avec la suspension, le changement de rôle et la création de compte).
  - **Ouvert** : le libellé figé d'un `account.deleted` fait par un administrateur **garde le nom** de la personne (c'est ce qui dit qui a été supprimé) alors que le compte est anonymisé ; à confirmer. Aucun appareil ni adresse IP n'est gardé à la connexion, et les **échecs de connexion** ne s'écrivent pas (point non tranché plus bas).
- **Employés : faits** (22/11/2026 ; ressource `employee`, catégorie « équipe », `features/employees/services.ts`). Décisions :
  - **Cinq actions** : `employee.created`, `employee.updated`, `employee.deleted`, et deux événements, `employee.suspended` et `employee.suspension-lifted`. Cible = la fiche, nommée « Prénom Nom » (figé) ; son téléphone, et l'ancien nom d'une fiche renommée, sont des termes de recherche.
  - **Le grade est un champ de la fiche** (`roleId`, une référence figée `{ id, label }`), pas une action à part : attribuer un grade écrit `employee.updated` avec l'ancien et le nouveau grade. **Les identifiants** sont dans `changes` (`from.id`, `to.id`) et **les noms sont aussi écrits en clair** dans le `context` (`previousRole`, `role` ; `null` : sans grade) — décidé le 22/11/2026 à la demande de l'utilisateur : la liste en tire le résumé « Grade : Employé → Manageur » (comme la maquette « Employé → Manageur ») sans charger `changes`, et le nom reste lisible si le rôle est renommé ou supprimé ; une ligne écrite avant cet ajout n'a que « Grade ». L'**affectation** (`zoneIds`) et les **secteurs** (`sectors`) sont des listes (éléments ajoutés et retirés), la **photo** (`photoId`) une liste d'un fichier (id du média et nom du fichier, jamais son contenu ; le nom de l'ancienne photo est lu **avant** que son fichier soit retiré). Champs : prénom, nom, genre, date de naissance, téléphone, **IBAN** (en clair, comme partout), secteurs, affectation, grade, photo.
  - **Jamais d'adresse e-mail ni de mot de passe** : le compte de connexion n'a pas de champ au catalogue, la saisie d'une création ne porte que la fiche et son grade (testé).
  - **L'avant se relit avant l'écriture** (`readForAudit` : la fiche entière, comme `loadEmployee`), l'après après ; `changes(avant, après)` ne garde que les champs qui diffèrent, **rien n'est écrit si rien n'a changé** (mêmes valeurs renvoyées, grade déjà attribué, même photo). **Une fiche introuvable n'est pas une panne** : rien n'est consigné, l'écriture refuse d'elle-même.
  - **Les actions groupées** (`changeRoleMany`, `setZonesMany`, `suspendMany`, `liftMany`, `deleteMany`) traitent les employés un par un (règle de rang, « dernier Admin ») et écrivent **une ligne par employé réellement touché, en un lot** (`recordMany`, `batchId`) ; un employé refusé ou déjà dans l'état demandé n'en a pas.
  - **Une suspension** écrit son motif, son début et sa fin dans le `context` (`endedAt: null` : sans fin) ; la ligne est écrite dès la suspension posée, **même si la fermeture des sessions** (un nettoyage au mieux) **échoue ensuite**. Le détail d'une ligne affiche « Motif », « Début » et « Fin » (« Sans fin »).
  - **La suppression** : une fiche **sans compte** écrit `employee.deleted` (l'instantané de la fiche, après l'archivage) ; **avec un compte, seule `account.deleted` est écrite** (la ligne de la catégorie « compte » est l'événement, la fiche archivée n'en ajoute pas une seconde).
  - **Le journal ne fait jamais échouer l'action** : relire, comparer et préparer une ligne sont protégés (`auditSafely`) ; une panne est consignée, la ligne manque. Un employé qui change **sa propre** fiche ou sa photo en est l'auteur (`currentUser.employeeId`).
  - **Pas de lien vers la fiche** depuis le détail du journal : une fiche d'employé s'ouvre dans la page Employés (panneau d'URL), pas par une adresse propre.
- **Rôles : faits** (22/11/2026 ; ressource `role`, **catégorie « sécurité »** — une famille à part, demandée par l'utilisateur le 22/11/2026 : « Sécurité », icône cadenas, filtre « Catégorie » de la page admin, jamais au profil —, `features/roles/services.ts`). Décisions :
  - **Trois actions** : `role.created`, `role.updated`, `role.deleted`. Cible = le rôle, nommé par son **nom** (figé) ; l'ancien nom d'un rôle renommé est un terme de recherche. Le grade d'un employé reste `employee.updated` (champ `roleId`).
  - **Champs** : nom, **rang** (celui de la page, de 1 : le `level` de la base plus un) et **permissions**. Les permissions sont une **liste** d'éléments `{ id, name }` **telles qu'on les stocke** (`collapsePermissions` : `client:*` est un seul élément, ses actions n'y figurent pas — une action qu'une feature ajoutera plus tard ne change rien au journal) ; l'avant se range de la même façon (les permissions lues sont dépliées, on les replie), pour qu'enregistrer une liste équivalente ne fasse pas de faux changement. Une modification écrit donc les permissions **ajoutées et retirées** et le nom (ancien → nouveau).
  - **Libellés à la lecture** : la clé (`client:read`) est ce qui s'écrit ; la vue (`audit-view.ts`) la rend « Clients › Voir » / « Clients › Contrôle total » avec les libellés de `constants/permissions.ts` (ceux de la page « Rôles & permissions » : une reformulation vaut aussi pour l'historique). Une clé que le catalogue ne connaît plus garde sa forme brute (« ghost › fly »).
  - **Création** : la saisie (nom, rang, permissions de départ) et, quand on copie un rôle, `context.copiedFrom` (son nom). **Suppression** : l'instantané du rôle et, dans le `context`, **`memberCount`** (les membres touchés) et **`reassignedTo`** (le nom du rôle qui les reprend, absent sans membre). Les grades des membres déplacés **ne s'écrivent pas un à un** (une seule ligne : la suppression) ; les rangs des autres rôles qui se décalent non plus (effet de bord).
  - **L'auteur** est la fiche de l'acteur (`requireActor` rend maintenant `{ role, authorId }`) ; rien n'est écrit quand l'action est refusée, et **rien quand rien ne change** (même nom, mêmes permissions). Le journal ne fait jamais échouer l'action (`recordAudit` attrape la préparation). **Les seeds** (`seedDefaults`, `completeDefaultPermissions`, `renameLegacyPermissions`) ne sont pas journalisés : sans acteur, comme décidé pour tous les seeds. Aucun lien vers le rôle depuis le journal (un rôle supprimé ouvrirait le premier de la liste).
  - Vérifié sur une base Postgres jetable : création (copie d'un rôle), modification (nom + permissions), modification sans effet (aucune ligne), suppression ; la liste (`team`, auteur, « Nom, Permissions »), le détail (libellés, rang 5) et la recherche par l'ancien nom.
- **Secteurs : faits** (22/11/2026 ; ressource `zone`, **catégorie « paramètres »** — une famille à part, demandée par l'utilisateur le 22/11/2026 : « Paramètres », icône engrenage, filtre « Catégorie » de la page admin, jamais au profil —, `features/zones/services.ts`). Décisions :
  - **Trois actions** : `zone.created`, `zone.updated`, `zone.deleted`. Titres « Secteur ajouté / modifié / supprimé » (le mot de l'interface est « secteur » ; la ressource garde le nom `zone`). Champs : **nom** et **description** (facultative). Cible = le secteur, nommé par son nom (figé) ; l'ancien nom d'un secteur renommé est un terme de recherche.
  - **L'avant se relit avant l'écriture** (`findById`), l'après est la ligne écrite ; **rien n'est écrit si rien ne change** (mêmes valeurs renvoyées). **Une suppression relit les secteurs avant** (`findByIds`, nouveau : une zone supprimée en douce ne se relit plus) **et compte les employés** que la suppression désaffecte (`countEmployees`, nouveau, fiches non supprimées seulement) : `context.employeeCount`, absent quand personne n'y était affecté ; le détail l'affiche « Employés désaffectés ». Les fiches des employés **n'ont pas de ligne propre** pour cette désaffectation (une seule ligne : la suppression du secteur), comme les membres d'un rôle supprimé.
  - **`deleteMany`** écrit **une ligne par secteur réellement supprimé, en un lot** (`recordMany`, `batchId`) ; un secteur retenu par une marge ou introuvable (`fail`) n'en a pas.
  - **Aide partagée `lib/audit-safely.ts`** (`auditSafely`) : préparer une ligne (relire, comparer, figer) ne fait jamais échouer l'action ; une panne est consignée et la ligne manque. Extraite de `employees/` (copie locale) et reprise par `roles/` et `zones/`.
  - Vérifié sur une base Postgres jetable : création, deux modifications dont une sans effet (aucune ligne), suppression d'un secteur avec deux employés affectés (un archivé, non compté), suppression multiple (un lot, un secteur inconnu en `fail`) ; liste (catégorie `agency`, lot — avant le passage en « paramètres »), détail et recherche par l'ancien nom.
- **Marges : faites** (22/11/2026 ; ressource `transaction-type`, **catégorie « paramètres »**, choisie par l'utilisateur comme celle des secteurs, `features/transaction-types/services.ts`). Décisions :
  - **Trois actions** : `transaction-type.created`, `transaction-type.updated`, `transaction-type.deleted`. Titres « Marge ajoutée / modifiée / supprimée » (le mot de l'interface est « marge » ; la ressource garde le nom `transaction-type`, qu'il ne faut pas confondre avec `transaction.*`). Cible = la marge, nommée par son nom (figé) ; l'ancien nom et **le nom de son secteur** sont des termes de recherche.
  - **Champs** : nom, **pourcentage** (nouvelle nature `percent` : 20 pour 20 %, affichée « 20 % »), **sens** (énumération : Augmentation / Réduction), **mode de commercialisation** (Location / Vente) et **secteur** (`zoneId`, une référence figée `{ id, label }` : le nom du secteur, relu par la jointure du repository ; un secteur renommé n'est pas une modification de la marge).
  - **L'avant se relit avant l'écriture** (`findByIds`, nouveau : une marge supprimée en douce ne se relit plus), l'après est la ligne écrite relue avec son secteur ; **rien n'est écrit si rien ne change**. **`deleteMany`** écrit **une ligne par marge réellement supprimée, en un lot**.
  - **`setZoneMany`** (affecter plusieurs marges à un secteur, ou les détacher) écrit **une ligne `transaction-type.updated` par marge dont le secteur change réellement, en un lot** (champ `zoneId`, de l'ancien au nouveau secteur) ; une marge déjà dans ce secteur, ou introuvable, n'en a pas.
  - Le seed (`seedDefaults`) n'est pas journalisé (sans auteur). Vérifié sur une base Postgres jetable : création (avec et sans secteur), modification, modification sans effet (aucune ligne), affectation groupée (une marge déjà dans le secteur, une inconnue), détachement, suppression et suppression multiple ; liste (catégorie `settings`, lots, « Nom, Pourcentage », « Secteur »), détail et recherche par le nom du secteur.
- **Taxes : faites** (22/11/2026 ; ressource `tax`, **catégorie « paramètres »**, choisie par l'utilisateur comme celle des marges et des secteurs, `features/taxes/services.ts`). Décisions :
  - **Trois actions** : `tax.created`, `tax.updated`, `tax.deleted` (« Taxe ajoutée / modifiée / supprimée »). Champs : nom, **type** (Fixe / Pourcentage), **montant** (`amount`, dollars), **taux** (`rate`, pourcentage) et description (facultative).
  - **La valeur s'écrit selon le type** : une taxe fixe porte un `amount` (« 500 $ »), un pourcentage un `rate` (« 7 % »), l'autre champ est vide — un seul champ `value` n'aurait pas dit son unité. Changer le seul taux ne touche qu'un champ ; changer le type écrit trois changements (le type, le montant qui apparaît, le taux qui disparaît).
  - **L'avant se relit avant l'écriture** (`findById`) et sert aussi à la cohérence du type et de la valeur (une seule lecture) ; **rien n'est écrit si rien ne change**. **`deleteMany`** relit les taxes (`findByIds`, nouveau) et écrit **une ligne par taxe réellement supprimée, en un lot**. Pas de seed pour les taxes.
- **Décorateurs : faits** (22/11/2026 ; ressource `decorator`, **catégorie « agence »**, choisie par l'utilisateur — la première action de cette catégorie —, `features/decorators/services.ts`). Décisions :
  - **Trois actions** : `decorator.created`, `decorator.updated`, `decorator.deleted` (« Décorateur ajouté / modifié / supprimé »). **La photo est un champ de `decorator.updated`** (`updatePhoto` : poser, remplacer, retirer), comme pour un employé ; il n'y a pas d'action à part. Cible = « Prénom Nom » (figé) ; son téléphone et l'ancien nom d'un décorateur renommé sont des termes de recherche.
  - **Champs** : prénom, nom, téléphone, **adresse e-mail**, expérience, temps de création moyen, type de décoration, photo. Le téléphone et l'e-mail y figurent en clair : ils sont **publics** dans le catalogue depuis le 11/11/2026 (`decisions/decorateurs.md`) ; la photo est une liste d'un fichier (id du média et nom du fichier, jamais son contenu ; **le nom de l'ancienne photo est lu avant que son fichier soit retiré** du stockage).
  - **Une modification de texte** ne relit pas la photo (champs de texte seulement) ; **une photo** écrit sa ligne avant le nettoyage de l'ancien fichier ; la même photo ne change rien. **L'avant se relit avant l'écriture**, **rien n'est écrit si rien ne change**. **Suppression** : l'instantané (photo comprise) lu avant ; **`deleteMany`** écrit **une ligne par décorateur réellement supprimé, en un lot** (`findByIds`, nouveau).
  - Vérifié sur une base Postgres jetable (taxes et décorateurs ensemble) : créations, modifications dont une sans effet (aucune ligne), changement de type d'une taxe, photo remplacée puis retirée, suppressions simples et multiples ; liste (catégories `settings` et `agency`, lots), détail et recherche par le nouveau nom.
- **Galerie : faite** (22/11/2026 ; ressource `gallery`, **catégorie « agence »**, choisie par l'utilisateur, `features/gallery/services.ts`). Décisions :
  - **Une seule action, `gallery.updated`** (« Galerie modifiée ») : « Publier la galerie » (`publish`) remplace le bloc entier en une transaction ; le journal écrit **ce que la publication a changé**. La galerie n'a pas d'identifiant : cible sans id, nommée « Galerie ». Les noms des catégories et des biens ajoutés et retirés sont cherchables.
  - **Cinq champs** : `categories`, `hiddenCategories` (catégories masquées : ajoutée = masquée, retirée = montrée) et `properties` sont des **listes** (éléments ajoutés et retirés ; un bien s'écrit « Catégorie › Bien », le même bien dans deux catégories est deux éléments) ; **`categoryOrder` et `propertyOrder`** sont les noms **dans l'ordre d'affichage** (valeurs structurées, affichées « Villas, Lofts »).
  - **L'ordre est un sujet de la publication** (glisser-déposer) : une liste ordinaire l'ignorerait. Il est **restreint à ce qui était déjà dans la galerie** (ajouter ou retirer n'est pas réordonner), et `propertyOrder` regroupe les biens **par catégorie, les catégories rangées par nom** (réordonner les catégories ne change pas l'ordre des biens). Réordonner seulement les biens d'une catégorie n'écrit que `propertyOrder`.
  - **L'avant se lit avant le remplacement** (catégories et biens, sans les couvertures), l'après est la galerie relue par la publication ; **rien n'est écrit si rien ne change** (republier la même galerie). Le journal ne fait jamais échouer la publication.
  - Vérifié sur une base Postgres jetable : première publication, republication sans effet (aucune ligne), réordonnancement + visibilité, retrait d'une catégorie, galerie vidée ; liste (catégorie `agency`, « Catégories, Catégories masquées, Biens »), détail et recherche par le nom d'un bien.
- **Biens d'exception : faits** (22/11/2026 ; ressource `featured-property`, **catégorie « agence »**, la même que la galerie, choisie par l'utilisateur, `features/featured-properties/services.ts`). Décisions :
  - **Une seule action, `featured-property.updated`** (« Biens d'exception modifiés »), comme la galerie : `publish` remplace la liste entière (5 biens au plus, **le premier est la grande carte**) ; cible sans id, nommée « Biens d'exception » ; les noms des biens ajoutés et retirés sont cherchables.
  - **Trois champs** : `properties` (liste : biens ajoutés et retirés), `order` (les noms **dans l'ordre d'affichage**, restreints aux biens déjà placés : ajouter ou retirer n'est pas réordonner) et **`mainProperty`** (« Grande carte » : le bien en tête, une référence figée). `mainProperty` change aussi quand un ajout en tête ou un retrait fait passer un autre bien en première position, ce que l'ordre restreint ne dirait pas.
  - **L'avant se lit avant le remplacement** (`findPlaced`, hors ligne compris : un bien déjà placé qui est passé hors ligne garde sa place, réordonner ne l'ajoute ni ne le retire), l'après est la liste relue par la publication ; **rien n'est écrit si rien ne change**. Le journal ne fait jamais échouer la publication.
  - Vérifié sur une base Postgres jetable (couvertures simulées) : première publication, republication sans effet (aucune ligne), un bien ajouté en tête (nouvelle grande carte), réordonnancement, section vidée ; liste (catégorie `agency`, « Biens, Grande carte », « Ordre, Grande carte »), détail et recherche par le nom d'un bien.
- **Types et catégories de biens : faits** (22/11/2026 ; ressources `property-type` et `property-category`, **catégorie « paramètres »**, choisie par l'utilisateur, `features/property-types/services.ts` et `features/property-categories/services.ts`, **deux features parallèles, même mécanique**). Décisions :
  - **Trois actions chacune** : `*.created`, `*.updated`, `*.deleted` (« Type de bien ajouté / modifié / supprimé », « Catégorie de bien ajoutée / modifiée / supprimée »). Champs : **nom** et **visibilité** (`isVisible`, « Visible » : visible dans les filtres du catalogue public).
  - **`setVisibilityMany`** (rendre plusieurs visibles ou masqués) écrit **une ligne `*.updated` par élément dont la visibilité change réellement, en un lot** (un élément déjà dans cet état n'en a pas) ; **`deleteMany`** une ligne par élément réellement supprimé, en un lot. L'avant se relit avant l'écriture (`findByIds`, nouveau) ; rien n'est écrit si rien ne change ; les seeds ne sont pas journalisés (sans auteur).
- **Liens utiles : faits** (22/11/2026 ; ressource `link`, **personnels compris**, `features/links/services.ts`). Décisions :
  - **Trois actions** : `link.created`, `link.updated`, `link.deleted` (« Lien ajouté / modifié / supprimé »). Champs : titre, description (facultative), **adresse**, **« Lien de l'agence »** (`isPublic`) : rendre un lien public ou le reprendre en favori est `link.updated`. L'adresse et l'ancien titre sont cherchables. Le lien est lu **avant** l'écriture par le service lui-même (`findVisible`) : aucune lecture de plus.
  - **La catégorie dépend de la portée du lien** (comme celle d'une transaction dépend de son mode) : `context.linkScope` vaut `agency` (un lien public) ou `personal` (un favori). Un lien de l'agence est de l'**« agence »** ; **un favori personnel est « privé »** (décidé le 22/11/2026). Un lien qui change de portée est de l'agence (il l'était, ou il le devient). Sans `linkScope`, l'écriture refuse la ligne.
  - **Le détail affiche « Portée : Lien de l'agence / Lien personnel »** ; `deleteMany` écrit une ligne par lien réellement supprimé, en un lot, chacune avec sa portée.
- **La catégorie « privé » : lue par le seul rôle système** (22/11/2026, à la demande de l'utilisateur). Elle ne contient que les favoris personnels (`AUDIT_SYSTEM_ONLY_CATEGORIES`). Règle **côté serveur**, pas seulement dans l'interface : `collections` exclut ces lignes **dans la requête** (`notInArray`, avant le total et la pagination) pour tout lecteur dont le rôle n'est pas de `kind` `system`, même avec `audit-log:read-all` et même s'il demande la catégorie ; `getById` répond **`NotFound`** (comme une ligne inexistante : son existence ne se devine pas) ; **« Mes activités » ne les montre à personne**, le rôle système compris (la catégorie n'est pas dans `ACTIVITY_TYPES`, le schéma la refuse). La page n'offre l'option « Privé » du filtre « Catégorie » qu'au rôle système (`canViewPrivate`). Vérifié sur une base Postgres jetable : le rôle système lit 14 lignes, un autre rôle 10 (aucune privée, total compris), la demande explicite de `private` rend 0 et le détail d'une ligne privée est introuvable.
- **Avant de tester sur une vraie base**, `0036` doit être appliquée : sinon chaque action instrumentée consigne une erreur d'écriture (sans conséquence fonctionnelle).

### Couverture du journal : ce qui écrit, ce qui reste (22/11/2026)

Le catalogue (`AUDIT_RESOURCES`) a **quinze ressources** : `account`, `client`, `decorator`, `employee`, `featured-property`, `gallery`, `link`, `property`, `property-category`, `property-type`, `role`, `tax`, `transaction`, `transaction-type`, `zone` (22/11/2026 : 48 actions). Une ressource s'ajoute au catalogue **quand la feature qui l'écrit est instrumentée** : ses actions, ses champs audités (`AUDIT_FIELDS`), ses titres (`AUDIT_ACTION_TITLES`) et sa catégorie. Aucune route ne contourne le service : une feature qui écrit sans appeler `AuditServicesImpl` n'est pas journalisée.

**Couvert**

| Ressource (catégorie) | Feature | Journalisé | Pas encore |
|---|---|---|---|
| `client` (client) | `clients/` | `create`, `update` (dont « décédé »), `delete`, `deleteMany`, `declareDeathMany` | `client.restored` (la restauration n'existe pas) ; **les documents du client** (`client-documents/` : ajout et suppression) |
| `property` (bien) | `properties/` | `create`, `update` (champs, description en blocs, photos ajoutées et retirées), `delete`, `deleteMany`, `setAvailableMany`, `setOnlineMany` | `property.restored` ; **les routes directes des photos** (`property-photos/` : `remove`, `reorder`, `setCover`, `restore`, `attach`, `replace` appelés hors de `properties.update`) ; **la reprise de la V1** (`imports/`) écrit `property.created` de chaque bien repris (session, date de création du bien ; posée ou réécrite à chaque passage) |
| `transaction` (vente ou location) | `transactions/` | `create`, `update` (statut, clés, facture), `delete`, `deleteMany` | `transaction.restored` ; **la reprise de la V1** (`imports/`) : depuis le 24/11/2026 elle écrit `transaction.created` pour chaque transaction reprise (auteur : son vendeur, date : sa création dans la V1) |
| `account` (compte) | `accounts/` et `employees/` | connexion, e-mail, mot de passe (le sien, ou réinitialisé par un administrateur), déconnexion (la sienne, ou d'un, de plusieurs, de tous), suppression (la sienne, ou d'un employé qui a un compte) | **création d'un compte** (`employees.create`, premier Admin `bootstrapAdmin`), **suspension / levée**, **changement de rôle** (équipe, voir plus bas) ; échecs de connexion, appareil et IP (non tranché) |

**Couvert — catégorie « équipe » : la fiche de l'employé** (`employee`) ; **catégorie « sécurité » : le rôle** (`role`), 22/11/2026 :

| Ressource | Feature | Journalisé | Pas encore |
|---|---|---|---|
| `employee` (équipe) | `employees/` | `create` (la fiche et son compte, une seule ligne `employee.created`, datée de la création de la fiche quand `createdAt` est imposé — la reprise de la V1, rôle système seulement), `update`, `updatePhoto`, `updateMyProfile` (la sienne), `setZonesMany`, `changeRole` / `changeRoleMany` (le grade, un champ de la fiche) → `employee.updated` avec ce qui a changé ; `suspend` / `suspendMany` → `employee.suspended` ; `lift` / `liftMany` → `employee.suspension-lifted` ; `delete` / `deleteMany` d'une **fiche sans compte** → `employee.deleted` | `employee.restored` (la restauration n'existe pas) ; la création du premier Admin (`bootstrapAdmin`, `/creer-admin`) et le seed, sans auteur |
| `role` (sécurité) | `roles/` | `create` (saisie, rôle copié), `update` (nom, **permissions ajoutées et retirées**) , `delete` (instantané, membres touchés, rôle de reprise) | `role.restored` (la restauration n'existe pas) ; les seeds (`seedDefaults`, `completeDefaultPermissions`), sans auteur ; les grades des membres déplacés par une suppression (une seule ligne) |

**Couvert — catégorie « paramètres » : les secteurs** (`zone`), **les marges** (`transaction-type`), **les taxes** (`tax`), **les types et catégories de biens** (`property-type`, `property-category`) ; **catégorie « privé » (rôle système) et « agence » : les liens utiles** (`link`) ; **catégorie « agence » : les décorateurs** (`decorator`) , la galerie (`gallery`) et les biens d'exception (`featured-property`), 22/11/2026 :

| Ressource | Feature | Journalisé | Pas encore |
|---|---|---|---|
| `zone` (paramètres) | `zones/` | `create`, `update` (nom, description), `delete`, `deleteMany` (une ligne par secteur réellement supprimé, en un lot) | `zone.restored` (la restauration n'existe pas) ; le seed (`seedDefaults`), sans auteur |
| `transaction-type` (paramètres) | `transaction-types/` | `create`, `update` (nom, pourcentage, sens, mode, secteur), `delete`, `deleteMany` (un lot), `setZoneMany` (une ligne par marge dont le secteur change, en un lot) | `transaction-type.restored` (la restauration n'existe pas) ; le seed, sans auteur |
| `property-type`, `property-category` (paramètres) | `property-types/`, `property-categories/` | `create`, `update` (nom, visibilité), `delete`, `deleteMany` (un lot), `setVisibilityMany` (une ligne par élément dont la visibilité change, en un lot) | `*.restored` (la restauration n'existe pas) ; les seeds, sans auteur |
| `link` (agence ou privé selon la portée) | `links/` | `create`, `update` (titre, description, adresse, portée), `delete`, `deleteMany` (un lot) ; les liens personnels compris, rangés « privé » (rôle système seul) | `link.restored` (la restauration n'existe pas) ; `frame` (lecture) hors journal |
| `tax` (paramètres) | `taxes/` | `create`, `update` (nom, type, montant ou taux, description), `delete`, `deleteMany` (un lot) | `tax.restored` (la restauration n'existe pas) |
| `featured-property` (agence) | `featured-properties/` | `publish` → `featured-property.updated` : biens ajoutés et retirés, ordre, bien de la grande carte | rien (une seule action) |
| `gallery` (agence) | `gallery/` | `publish` → `gallery.updated` : catégories, catégories masquées et biens ajoutés et retirés, ordre des catégories et des biens | rien (une seule action) |
| `decorator` (agence) | `decorators/` | `create`, `update` (champs de texte), `updatePhoto` (→ `decorator.updated`, champ « Photo »), `delete`, `deleteMany` (un lot) | `decorator.restored` (la restauration n'existe pas) ; **la reprise de la V1** : elle passe par `create` (API ordinaire), dont la ligne est datée de la création du décorateur quand `createdAt` est imposé, **pour le rôle système seulement** (`auditCreatedAt`) |

**Toute l'agence est couverte** (22/11/2026) : secteurs, marges, taxes, types et catégories de biens (« paramètres »), décorateurs, galerie, biens d'exception et liens de l'agence (« agence »), favoris personnels (« privé »).

**Reste à arbitrer** :

- **Reprise de la V1** (`imports/`) : elle écrit des clients, des biens, des transactions **sans passer par leurs services**, avec des dates imposées. Journaliser des centaines de lignes « sans auteur » dans le même journal, ou la laisser hors journal (le journal commence à l'instrumentation, comme les indicateurs de « Mes activités ») ?
- **Seeds** (`seedDefaults` des rôles, types, catégories, marges, secteurs) : sans employé, donc **non journalisés** par défaut.
- **Restauration** : `client.restored`, `property.restored`, `transaction.restored` sont au catalogue mais **aucune feature n'a de `restore` / `restoreMany`** (lot à part : bouton « Restaurer » du journal). La restauration d'une photo (`property-photos.restore`, 30 jours) est un cas à part : une modification du bien ou une action propre ?

**Hors journal par nature** : `medias/`, `storage/`, `uploads/` (les fichiers passent par leur propriétaire : le bien, le client, le décorateur, l'employé), `transaction-stats/` (peuplement du suivi, rôle système), `dashboard/` et `paginations/` (lecture seule), `audit/` lui-même (le journal ne se journalise pas).

### Lecture : repository, service et routes (22/11/2026)

La liste et le détail de la page admin. **Un seul repository de lecture et une seule fabrique de vues serviront aussi au profil** (« Mes activités » : même `findPage`, borné à la fiche de la session) : rien n'est écrit pour l'un qui ne serve pas à l'autre.

- **Permissions** (`features/roles/entities/permissions.ts`) : `audit-log` = `read`, **`read-all`**, `export`, `delete`, `purge`, `restore`. `read` = ses propres actions, `read-all` = tout le journal (la page admin) ; **`delete`, `purge` et `restore` sont désormais dans `SYSTEM_ONLY_PERMISSIONS`** (le contrôle total du Patron se déplie sans elles). Libellé « Voir tout » ; l'entrée « Journal d'audit » du menu exige `audit-log:read-all`.
- **`AuditServicesImpl.collections(query)`** (`audit-log:read-all`) : une page de **vues** (`AuditLog`), sans argument la plus récente d'abord. **`getById(id)`** (`audit-log:read-all`) : le détail (`AuditLogDetail`), `NotFound` si inconnu. Le filtre **`restorable=true` est réservé au rôle système** (`ForbiddenError("audit-log:restore")` sinon : l'écran « À restaurer » est celui qui restaure) ; `restorable=false` ne filtre pas.
- **La vue d'une ligne** (`entities/audit-view.ts`, fonctions pures) : `title` (« Client modifié » ; une transaction dit son mode, « Vente ajoutée » / « Location modifiée », lu dans `context.commercialMode`), `summary` (l'**ajout** d'une location ou vente : « Client : Prénom Nom », le client de la saisie ; l'ajout d'un client : « Prénom Nom » seul, sa cible figée ; une modification : les libellés des champs modifiés, « Nom, Prix de vente »), `target { id, label }` (le nom **figé**), `author { id, firstName, lastName, photoUrl, role }` (`null` sans employé), `batchId`, `commercialMode` et `amount` (le total d'une transaction, lu dans `input` ou `snapshot`), `restorable`. Les titres vivent dans le catalogue (`AUDIT_ACTION_TITLES`, `AUDIT_TRANSACTION_TITLES`) : **rien n'est stocké**, une reformulation vaut aussi pour l'historique.
- **Le détail** ajoute `kind`, `version`, `changes` (`value` : ancien → nouveau, une énumération par son libellé ; `rich` : `chars` + blocs retirés / ajoutés ; `list` : éléments ajoutés / retirés), `input` (la saisie) et `snapshot` (l'instantané), chacun en libellé / nature / valeur dans l'ordre du catalogue, et `context`. **Une action, un champ ou une version inconnus s'affichent avec leur clé brute** (`nature: "unknown"`), sans faire échouer la page.
- **La liste ne charge pas `data`** : le repository lit par un chemin JSON `data -> 'context'`, `jsonb_path_query_array(data, '$.changes[*].field')` (les clés des champs modifiés) et `coalesce(data #> '{input,total}', data #> '{snapshot,total}')` ; le détail charge `data` en entier, par identifiant.
- **Recherche sans casse ni accents, côté SQL et côté saisie** : la saisie passe par `normalizeSearchText` (la fonction qui écrit `searchText`) ; `searchText` est comparé tel quel, et le prénom et le nom de l'auteur par `regexp_replace(normalize(lower(…), NFD), '[\u0300-\u036f]', '', 'g')` : « eva » trouve « Éva », « eclipse » trouve « Éclipse ». Chaque mot est cherché dans la cible, ses références ou l'auteur (`paginations`, AND entre les mots).
- **Filtres** : `from` / `to` (jours, `to` jusqu'à la fin de son jour : `dayStart` est promu dans `core/dates.ts`, le tableau de bord l'importe), `authorIds`, `categories`, `resources`, `actions`, `targetId`, `batchId`, `restorable`. Tri : `createdAt` (défaut, décroissant), `author` (nom puis prénom), `action`, `category`, `targetLabel` ; `id` départage.
- **« Restaurable »** : une suppression d'une ressource restaurable (`AUDIT_RESTORABLE_RESOURCES` : client, bien, transaction ; **pas** un compte) **qu'aucune ligne de la même cible n'a suivie** (`NOT EXISTS` d'une ligne plus récente, par l'index `(resource, target_id, created_at)`). Le même prédicat filtre (`restorable=true`) et pose la colonne `restorable` de chaque ligne.
- **Routes** (`app/api/v1/(audit-logs)/`) : `GET /api/v1/audit-logs` et `GET /api/v1/audit-log/[id]`. **Lecture seule** : aucune écriture par l'API, le journal s'écrit par les services.
- **Vérifié sur une base Postgres jetable** (détruite ensuite), avec de vraies lignes : recherche sans accents (cible, adresse, auteur, deux mots dans n'importe quel ordre, jokers `%` et `_` cherchés littéralement), périodes, filtres, tri par auteur, pagination sans ligne perdue ni doublée, colonnes lues par chemin JSON, « à restaurer » (une suppression suivie d'une restauration n'en est plus une, un compte jamais), `findById`.
- **Point d'attention** : un Patron créé **avant** `read-all` a `audit-log:read` mais pas `audit-log:read-all`, et `completeDefaultPermissions` n'ajoute que les ressources sans aucune ligne : il faut lui accorder « Voir tout » (par l'éditeur de rôle) ou étendre le seed (voir « Points ouverts »).

### Page admin : détail en fenêtre, pas en aside (20/11/2026)

- **Le détail d'une ligne s'ouvre dans une fenêtre à corps scrollable** (en-tête et pied fixes), **pas dans un panneau latéral** : choix de l'utilisateur, parce que le
  journal doit être **consultable en responsive sur mobile** et qu'un aside est désactivé sous `sm` (comme Employés et Décorateurs). La fenêtre passe par
  `useModalController` (`<Nom>Modal` dans `components/modal/`, aucun `detail/`) et se pose en **feuille du bas** sous `sm` (`MOBILE_SHEET_CLASS`, `decisions/modales.md`).
- Le contenu suit la forme de `data` : modification → ancien / nouveau par champ (texte riche : les blocs retirés et ajoutés du Markdown ; photos : données brutes) ; création → la
  saisie ; suppression → l'instantané et « Restaurer » (rôle système) ; lot → la liste des éléments.
- **Filtres de la page admin** (21/11/2026) : la **catégorie** est un `select` (pas de puces), la **période** reprend **le sélecteur du tableau de bord** (calendrier de plage et périodes prédéfinies), **« Cette semaine » par
  défaut** (lundi à aujourd'hui), sur la date de l'action. **Fait le 22/11/2026** : le sélecteur est promu dans **`components/shared/PeriodPicker/`** (`PeriodPicker`, textes en paramètres : `PeriodPickerTexts`) et sa logique pure dans `lib/period.ts` ; le tableau de bord, « Mes activités » et la page admin l'utilisent sans copie. Le profil l'a pris à la place de son `select` (voir « Profil » ci-dessous).
- **Mobile** : sous `md`, le tableau devient un **fil de cartes regroupées par jour** (le gabarit de « Mes activités », avec l'auteur en plus). La page admin exige `audit-log:read-all` ;
  l'onglet du profil, `audit-log:read`. Détail des trames : `maquette/decisions/bo-journal-audit.md`.

### Page admin : faite (22/11/2026)

`/admin/audit-logs` (`APP_PAGES.audit`, `app/(private)/admin/audit-logs/`) lit `GET /api/v1/audit-logs` et `GET /api/v1/audit-log/[id]`. Branche `feat/page-admin-journal-audit`. **Fait** :

- **Tableau** (`DataTable`, mode serveur, état dans l'URL) : Date (tri par défaut, la plus récente d'abord), Auteur (avatar, « Prénom Nom », grade ; « Système » sans employé), Action (médaillon de catégorie, « Libellé — cible », résumé, montant), **Type** (22/11/2026 : un badge qui dit la nature de l'action, lue sur le suffixe de sa clé par `actionTypeOf` — **Création** en vert, **Modification** en or, **Suppression** en rouge, **Restauration** en neutre, **Événement** pour une connexion, un mot de passe ou une déconnexion ; non triable, l'API ne trie pas par type ; il remplace l'étiquette « Supprimé » / « Restauré » de la ligne d'action, qui ne garde que le montant), Catégorie ; Auteur, Type et Catégorie se masquent. Les quatre colonnes se trient (`createdAt`, `author`, `action`, `category` : des colonnes à **accesseur**, une colonne `display` ne se trie pas). 15 par page, puis 30 et 60.
- **Filtres** : recherche « Cible, auteur… », puis un seul bouton **« Filtres »** (22/11/2026, à la demande de l'utilisateur : Auteur et Catégorie ne sont plus deux listes isolées de la barre d'outils) qui ouvre un panneau de 320 px calqué sur celui de Locations - Ventes — brouillon, « Réinitialiser » (vide le brouillon sans l'envoyer), « Appliquer » (envoie, retour en page 1, ferme) ; le bouton annonce le nombre de filtres actifs, **un par liste** (`FilterMultiSelect`, choix multiple ; les auteurs viennent de `GET /employees/team`, ouvert à toute session), **Période** (`PeriodPicker`, « Cette semaine » par défaut : `from` / `to` / `period=all` dans l'URL, résolus en jours pour l'API par `resolvePeriod`), **« À restaurer »** (bouton à bascule, `restorable=true`, montré seulement avec `audit-log:restore`, donc au rôle système). La période n'est pas un « filtre actif » : une liste vide sans recherche ni filtre dit « Aucune action sur la période », pas « aucun résultat ».
- **Fenêtre de détail** (`useAuditLogDetailModal`, 600 px, corps qui défile, **feuille du bas sous `sm`**) : en-tête (médaillon rouge pour une suppression), cartes Auteur et Cible (la cible **figée**), puis selon l'action : modifications (ancienne valeur barrée → nouvelle ; texte riche : `chars` + blocs retirés / ajoutés, « Seule la mise en forme a changé » quand le texte lu est le même ; liste : éléments ajoutés / retirés), saisie d'une création, instantané d'une suppression restaurable avec sa mention, contexte (mode, mot de passe temporaire ; une clé inconnue garde sa clé brute). Le détail se charge à l'ouverture (`useFetchAuditLog`, gardé 5 min : une ligne ne change jamais) ; une panne propose « Réessayer » sans fermer la fenêtre. Pied : « Fermer » et « Ouvrir la fiche du client / du bien » (pas pour une suppression : la fiche est archivée, ni pour une transaction ou un compte, qui n'ont pas de fiche à part).
- **Mobile** : sous `md` (`useMediaQuery`), le tableau devient `AuditLogCardList`, le fil de cartes par jour de « Mes activités » (`AuditLogFeed`, `showAuthor`, `onSelect`), avec recherche, filtres et la pagination partagée.
- **Briques partagées** : `AuditLogMedallion` (`components/shared/AuditLog/`, extrait du fil : le médaillon sert maintenant au fil, au tableau et à la fenêtre) ; `AuditLogFeed` devient **générique** (`onSelect` reçoit l'élément tel que l'appelant l'a fourni, `AuditLog`). Textes : `constants/audit-log.ts` (la période réutilise `ACTIVITY.period`).
- **Tests** : `tests/audit-logs-page.test.tsx` (requête par défaut, lignes, tri, URL → filtres, « À restaurer » selon le droit, vide / vide filtré / erreur, détail modification / suppression / création / erreur, mobile) et `tests/audit-logs-utils.test.ts`.

**Pas encore fait** (voir la maquette `bo-journal-audit.md`) : la **restauration** (cases, barre d'actions, bouton « Restaurer » du pied de fenêtre, confirmation — aucune feature n'a de `restore`), le **lot dépliable** (les lignes d'un même `batchId` s'affichent à plat), le **menu « ⋮ »** de ligne (« Voir le détail » et « Ouvrir la fiche » font déjà partie de la ligne et du pied de fenêtre ; « Restaurer » vient avec la restauration), le **compteur** de « À restaurer », « **Exporter** » (`audit-log:export`), le mode sélection mobile et la feuille de filtres du mobile (non dessinés). **Rien n'a été vu dans un navigateur** : les migrations `0036` / `0037` ne sont appliquées à aucune base, la page n'a été vérifiée que par les tests de composants.

### Profil : « Mes activités » sur le journal (22/11/2026)

L'onglet lit maintenant le journal : `listMyActivities` et `getMyActivitySummary` (`AuditServicesImpl`), **le mock est supprimé** (`features/audit/mocks/`).

- **Un seul repository et une seule fabrique de vues** pour le profil et la page admin : `listMyActivities` appelle le même `findPage` que `collections`, **borné à la fiche de la session** (`authorIds = [currentUser.employeeId]`, jamais un identifiant venu de la requête, même si le rôle a `read-all`), et rend les mêmes `AuditLog`. `ActivityPage` = `{ items: AuditLog[], total, nextOffset }`.
- **Permission `audit-log:read`** (ses propres actions). Les rôles par défaut Manageur et Employé l'ont dans leurs permissions de départ (`ENTRY_GRADE_PERMISSIONS` : `pnpm db:seed` l'ajoute à ceux qui n'ont aucune ligne `audit-log`) ; **les rôles personnalisés existants ne l'ont pas** (point ouvert). L'onglet « Mes activités » **n'existe pas** sans elle (un lien `?view=activites` ouvre l'onglet par défaut) plutôt qu'un panneau qui n'affiche qu'une erreur. Une personne sans fiche employé n'a aucune action.
- **Filtres** : les **catégories en choix multiple** (`types`, la liste vide = les cinq catégories du profil : vente, location, bien, client, compte ; **l'équipe et l'agence n'y figurent jamais**, le schéma les refuse), la recherche (la même, sans accents) et la **période, une plage de jours `from` / `to`** (le même sélecteur de calendrier que le tableau de bord, **« Cette semaine » par défaut**, « Toute la période » = aucune borne), envoyée comme le `from` / `to` de la page admin. Plus de « 7 / 30 / 90 jours » ni de puces. Pages de 8 : l'offset se convertit en page (arrondi à sa page), `nextOffset` est le décalage suivant ou `null` à la dernière.
- **Indicateurs : calculés sur le journal, pas sur les tables métier** (sur la plage choisie ; la **période précédente a la même durée et touche la plage** — du 16 au 22 novembre, le 9 au 15 ; **sans début** (« Toute la période », « Jusqu'au »), il n'y en a pas : `delta: null`, la tuile écrit « Pas de période précédente ») — **écart avec le choix retenu par défaut le 21/11/2026** (« sur les tables métier, pour que l'historique repris de la V1 y compte »), pour une raison : `properties` et `clients` **n'ont pas d'auteur** (seul `transactions.sellerId` existe), donc « biens ajoutés » et « clients suivis » ne peuvent venir que du journal, et deux sources pour quatre tuiles auraient donné des chiffres qui ne se recoupent pas. Un indicateur = ce que la fiche a **créé** sur la période (`transaction.created` rangé en vente ou en location par sa catégorie, `property.created`, `client.created`) ; l'écart se fait avec la période précédente de même durée qui la touche. **Conséquence** : ce qui a été fait avant le journal (les actions d'avant l'instrumentation) n'est pas compté ; **les locations, ventes et biens de la V1 le sont depuis le 24/11/2026** (la reprise écrit leur `transaction.created` et `property.created`, à leur date de la V1 : une transaction compte pour son vendeur, un bien pour la session qui l'a repris, sur la plage qui contient cette date). **À confirmer.**
- **Vérifié sur une base Postgres jetable** : les lignes des deux fiches ne se mélangent pas, la catégorie d'équipe est écartée, les périodes 7 / 30 / 90 jours bornent bien, la recherche sans accents, la pagination sans ligne perdue ni doublée, les indicateurs et leur écart, une personne sans fiche.

#### Réutilisation côté front (profil → page admin)

Pour que la page admin reprenne ce qui sert déjà au profil, rien de ce qui est commun n'est resté dans `app/(private)/profil/` :

- **`lib/audit-log-format.ts`** (pur) : `groupByDay` (le fil regroupé par jour, ordre reçu gardé), `dayLabel`, `formatAmount` (« 60 $ / jour » (une location se paie **par jour**, pas par mois)). `calendarDaysBetween` et `formatTime` sont promus dans `lib/date-format.ts` (« Mon profil » les ré-exporte).
- **`components/shared/AuditLog/`** : `audit-log-meta.ts` (libellé, icône et ton de **chaque** catégorie, l'équipe et l'agence comprises ; une catégorie inconnue prend une icône neutre ; `isDeletion` / `isRestoration` se lisent sur la clé de l'action) et `audit-log-feed.tsx` (`AuditLogFeed` : le fil par jour, médaillon rouge pour une suppression, titre « Titre — cible », résumé, montant, heure ; `showAuthor` ajoute l'auteur pour la page admin ; `onSelect` fait de la ligne un bouton, pour la fenêtre de détail). **Le type `AuditLogFeedItem` décrit la vue sans importer `features/`** (règle 13 de `convention-code.md`) : `AuditLog` y est assignable par sa forme.
- **`components/shared/PeriodPicker/`** + **`lib/period.ts`** + **`hooks/use-current-minute.ts`** : le sélecteur de période du tableau de bord, promu (22/11/2026) ; ses textes sont ceux de la page (`constants/dashboard.ts`, `constants/activity.ts`). Le **choix multiple des catégories** est `DataTableMultiSelectFilter` (déjà partagé : le tableau de bord et la page Comptes l'utilisent), pas un nouveau composant.
- Le profil n'a gardé que ce qui lui est propre : le filtre de catégories, la recherche, les indicateurs et « Charger plus ». **La page admin reprendra** le fil (sous `md`), le vocabulaire visuel, le sélecteur de période et le choix multiple, et aura son propre tableau (`DataTable`) et sa fenêtre de détail.
- Le profil lit par **server actions** (existantes, « Mon profil » ne migre pas) ; la page admin lira par `GET /api/v1/audit-logs` : les deux rendent les mêmes `AuditLog`.

## Pourquoi

- Fiche plutôt que compte : un compte supprimé disparaît de la base, la fiche reste (cf. `profil.md`, « Pourquoi »).
- Best-effort : un journal qui peut faire échouer une vente est pire que le risque d'une ligne manquante, pour un volume faible.
- Ancien / nouveau et saisie : c'est ce qui rend un audit utile (qui a changé quel prix) ; la liste blanche et « jamais de secret » en bornent le risque.
- Restauration par feature : la logique de rétablissement (conflits d'unicité, parents supprimés, suivi des revenus) appartient à la feature qui
  connaît ses règles ; l'audit ne fait que proposer le point d'entrée.
- Pas de masquage : sans donnée bancaire ni secret à protéger, un niveau « sensible » ajouterait de la complexité sans rien protéger.

## Ordre de livraison

1. **Socle** : la **table et sa migration sont faites** (`0036_audit_logs.sql`, vérifiée sur une base jetable : toute la chaîne de migrations s'applique, valeurs par défaut, clé étrangère vers `employees`, `data` volumineux, chemin JSON des champs modifiés). Le **catalogue d'audit, le service d'écriture et les paramètres de la liste sont faits aussi, tests compris** (21/11/2026). Reste le repository de lecture. **`pnpm db:migrate` s'applique à la demande de l'utilisateur**, une base à la fois (cf. les bases du serveur).
2. **Profil réel** : `listMyActivities` / `getMyActivitySummary` lisent la base, le mock disparaît.
3. **Instrumentation** feature par feature : **clients, biens, transactions et comptes (faits, 22/11/2026)**, puis le reste : l'équipe (employés, rôles, suspensions, création de compte) et l'agence (secteurs, marges, taxes, décorateurs, galerie), dont les ressources et les actions sont à ajouter au catalogue.
4. **Permissions** : `read-all`, actions réservées au système, seed des rôles par défaut.
5. **Page admin** : maquette Open Design faite le 20/11/2026 (à valider) ; **la page est faite le 22/11/2026** (tableau, filtres, fenêtre de détail, fil mobile ; sans restauration ni export, voir « Page admin : faite »).
6. **Restauration** : `restore` / `restoreMany` par feature, bouton et sélection multiple dans le journal.

## Points ouverts

- **Le Patron existant et `audit-log:read-all`** *(à trancher)* : `completeDefaultPermissions` n'ajoute le contrôle total qu'aux ressources sur lesquelles le Patron n'a **aucune** ligne ; un Patron seedé avec `audit-log:read` ne reçoit donc pas `read-all`. Soit l'Admin le coche dans l'éditeur de rôle, soit le seed ajoute les nouvelles actions d'une ressource que le Patron contrôle déjà.
- **Rôles personnalisés existants** *(proposé, sans réponse)* : leur accorder `audit-log:read` une fois par un script de seed (ma préférence : voir sa
  propre trace n'est pas un privilège), ou laisser l'Admin le cocher à la main.
- **Références** (type, catégorie, secteur, client) *(proposé, sans objection)* : stocker `{ id, label }` figé pour que le journal reste lisible après
  un renommage.
- **Restauration hors du premier lot** *(proposé, sans objection)*.
- Connexions : échecs de connexion, adresse IP et navigateur conservés ou non — non tranché.
- Rétention : purge par ancienneté (`purge`) — durée non tranchée.
- Anonymisation d'un employé ou d'un client : l'ancien / nouveau et l'instantané contiennent leurs données ; non tranché (n'existe pas encore pour les clients).
- Maquette de la page admin : dessinée (liste, sélection, détail, restauration, mobile), **à valider** ; non dessinés : états chargement / vide / erreur, feuille de filtres et mode
  sélection du mobile ; format de l'export non tranché.
