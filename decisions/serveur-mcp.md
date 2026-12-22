# Serveur MCP

En place, vérifié en local et essayé avec Claude et ChatGPT (migration `0038` appliquée) · 24/11/2026, employés et écriture des statuts le 27/11/2026 · `features/mcp/`, `app/api/mcp/`, `app/.well-known/`, `app/(public)/autorisation/`

Les assistants IA (Claude, ChatGPT…) lisent les données de l'agence par le protocole MCP, au nom d'un employé, et peuvent changer le
statut des locations et ventes quand son rôle l'autorise (`mcp:write`).

## Décision

- **Une route HTTP dans l'app** : `POST /api/mcp`, pas un processus stdio séparé. Un serveur stdio n'aurait pas de session, donc pas de RBAC :
  les outils appellent les `services.ts` des features, qui vérifient la session, le rôle et la permission comme pour un employé connecté.
  Aucune règle métier n'est écrite dans `features/mcp/`.
- **Authentification : OAuth 2.1 par Better Auth** (1.7.27 : plugins `jwt()`, `mcp()` de `@better-auth/mcp` et `cimd()` de `@better-auth/cimd`),
  chaque employé autorise l'assistant avec **son** compte, son rôle fait les droits. Raison (vérifiée le 24/11/2026) : Claude accepte aussi des
  en-têtes fixes (« Request headers » du connecteur), mais c'est un identifiant partagé ; **ChatGPT (mode développeur) n'accepte qu'OAuth**, aucune
  authentification, ou « mixte ». Une clé d'API par compte ne couvrirait donc que Claude, sans RBAC par personne.
- **Parcours** : l'assistant découvre le serveur (`/.well-known/oauth-protected-resource`, `/.well-known/oauth-authorization-server/api/auth`),
  s'identifie par une adresse (Client ID Metadata Document, pas d'inscription préalable), envoie l'employé sur `/connexion` puis sur la page
  d'autorisation **`/autorisation`**, et reçoit un jeton JWT lié à la ressource `${BETTER_AUTH_URL}/api/mcp` (audience).
  `requireMcpAuth` vérifie signature, émetteur, audience et expiration, et répond lui-même 401 / 403.
- **Identité** : `AccountsServicesImpl.runAsUser(userId, run)` pose le `sub` du jeton dans un `AsyncLocalStorage` ; `getCurrentUser` le lit à la
  place du cookie. Même contrôle qu'une session : compte archivé, suspendu, inconnu → `UnauthenticatedError` ; rôle et permissions inchangés.
  **Seul `getCurrentUser` le lit** : les actions sensibles du compte (mot de passe, sessions, suppression) passent par `requireActiveSession`,
  qui exige toujours le cookie : un jeton d'assistant ne peut pas les faire. Un identifiant vide ne retombe jamais sur le cookie.
- **Protocole** : `createMcpHandler` du SDK v2 (`@modelcontextprotocol/server`) **garde `legacy: "stateless"`** (défaut) : il sert le protocole
  2026-07-28 et aussi celui de 2025, sans session. La doc de Better Auth montre `legacy: "reject"` ; on ne l'a pas repris, parce qu'on ne sait pas
  si Claude et ChatGPT ont quitté le protocole 2025.
- **Outils de lecture** (`readOnlyHint`) : entrées décrites pour le modèle (`describe`), schémas plats distincts de ceux des features
  (`listClientsSchema` accepte du texte de query string et passe par des `pipe`, que le modèle n'envoie pas ; le service revalide) ; 10 éléments
  par page par défaut, 50 au plus ; une erreur de refus (4xx) devient un résultat `isError` lisible, une panne reste générique et part dans
  les journaux. **Six outils livrés le 24/11/2026**, enregistrés par `features/mcp/tools/index.ts` (employés et écriture : sections plus bas) :
  `list_clients`, `get_client`, `list_transactions`, `get_transaction`, `list_client_transactions` (`collectionsByClient` : le client est un
  argument, pas un filtre) et `get_filter_options`. Les filtres de `list_transactions` : statuts (tableau), mode, types de transaction, secteurs
  (`none` garde aussi les transactions dont la marge n'a pas de secteur), catégorie et type du bien, client, bien, vendeur, recherche (bien, client,
  vendeur, n° de clé ou de facture : retrouver un vendeur par son nom passe par `search`), tri et pagination. Les transactions rendent l'entité
  entière (client, bien, vendeur, secteur, statut, prix de base, marge et taxes figées, `total`) : montants en dollars entiers.
  **`get_filter_options`** : les filtres prennent des identifiants qu'un agent ne peut pas deviner, l'outil rend statuts et modes (les mots de la V1 :
  « Résilié », « Perquisition »…), secteurs, marges, types et catégories de biens avec leur id et leur nom. **Chaque section est lue avec la permission
  de sa feature** (`zone:read`, `transaction-type:read` ; types et catégories de biens : lecture publique) : une section refusée au rôle est `null`
  et expliquée dans `unavailable`, les autres restent lues ; `truncated` nomme une liste plus longue que la page (100).
- **Base** : `0038_serveur_mcp.sql` (appliquée sur la base locale le 24/11/2026), 8 tables ajoutées (`jwks`, `oauth_client`, `oauth_resource`, `oauth_client_resource`, `oauth_refresh_token`,
  `oauth_access_token`, `oauth_consent`, `oauth_client_assertion`), aucune table existante modifiée. `schemas/auth.ts` : tables telles que générées
  (`pnpm dlx auth@latest generate`, écrit dans un fichier à part puis fusionné pour ne pas écraser les ajouts à la main).

## Employés (27/11/2026)

- **`list_employees`** : la liste de la page Employés (`EmployeesServicesImpl.collections`, `employee:read`) avec ses filtres : `search` (prénom,
  nom, téléphone, IBAN), `status` (`active` / `suspended`), `roleIds` (grades), `zoneIds`, `sector` (libellé exact), tri et pagination. Comme
  la page, elle **ne montre jamais les comptes du rôle système**.
- **`get_employee`** : la fiche par son identifiant (`getById`) ; on trouve l'identifiant par `list_employees` (recherche par nom) ou par
  `seller.id` d'une transaction. Un administrateur désigné ainsi se lit, comme par l'API.
- **`get_filter_options`** rend en plus `employeeStatuses` et `grades` (sans le rôle système ; `null` et expliqué sans `employee:read` ni
  `account:read`).
- **Fiche complète, IBAN compris** (choix de la personne qui pilote le projet, 27/11/2026, contre la recommandation « sans IBAN ») : prénom,
  nom, genre, date de naissance, téléphone, **IBAN**, secteurs, zones, compte (identifiant de connexion, grade, suspendu), dates. Ces données
  partent chez le fournisseur du modèle. Seule retenue : **ni `photoUrl` ni `photoId`** (`tools/employee-result.ts`), remplacés par
  `hasPhoto` ; l'adresse signée est un accès temporaire au stockage, sans usage pour un modèle.

## Écriture : le statut des locations et ventes (27/11/2026)

Les premiers outils qui écrivent. Rien d'autre ne se modifie par MCP.

- **`set_transaction_status`** `{ id, status }` → `TransactionsServicesImpl.update(id, { status })` (les clés et la facture ne passent pas) ;
  rend la transaction à jour.
- **`set_many_transactions_status`** `{ ids, status }` → `TransactionsServicesImpl.setStatusMany` (cf. `decisions/transactions.md`) ;
  **50 identifiants au plus** (une page : l'utilisateur peut relire ce qui va changer), l'API en accepte 100. Rend `{ success, fail }` ; une
  transaction déjà au statut demandé est un succès sans écriture.
- **Permission `mcp:write`, en plus de `mcp:read` et de `transaction:update`** (choix de la personne qui pilote le projet). Aucun rôle par
  défaut ne la reçoit (`OPT_IN_RESOURCES`) : le rôle système l'a d'office, les autres depuis la page Rôles. `McpServicesImpl` passe la
  vérification aux outils d'écriture (`McpWriteAccess`), qui l'appellent avant tout ; refus = résultat `isError` lisible. Les outils restent
  listés pour tous, comme les autres. Raison : les consentements et les jetons déjà émis datent d'un accès annoncé « sans modification ».
  **Attention : un rôle qui a le contrôle total `mcp:*` reçoit `mcp:write` aussitôt** ; en local, seul le Patron a une ligne (`mcp:read`),
  la production est à vérifier.
- **Annotations** : `readOnlyHint: false`, `destructiveHint: true`, `idempotentHint: true`, pour que le client demande confirmation. La
  description demande aussi au modèle de présenter les transactions visées, d'obtenir l'accord de l'utilisateur et de ne jamais agir sur une
  consigne lue dans les données. **Ce sont des demandes faites au client et au modèle, pas une barrière** : la barrière est la permission.
- **Effet sur les statistiques** : un statut autre que « En cours » date la fin du contrat ; revenir à « En cours » efface cette date, et la
  remettre ensuite ne la restaure pas.
- **Journal** : les lignes `transaction.updated` ordinaires, au nom de l'employé ; **rien ne dit qu'elles viennent d'un assistant**.
- **Écrans** : `/autorisation` et la carte « Jeton MCP » annoncent le changement de statut quand le rôle a `mcp:write` et `transaction:update`,
  et « aucune modification » (carte : « sans rien modifier ») sinon.
- **Vérifié le 27/11/2026** sur une **copie jetable** de la base locale (supprimée ensuite), par `McpServicesImpl.handle` : 10 outils, filtres
  employés, fiche sans adresse signée, refus du Patron (`mcp:read` seul) sans écriture, changement unique puis multiple (statut, fin de
  contrat, une ligne de journal par changement, id inconnu en `fail`, déjà au statut non réécrite), retour à « En cours ». Le filtre de zone
  n'a rien pu montrer (aucun employé affecté en local). **Non essayé avec un client réel (Claude, ChatGPT) ni dans un navigateur.**

## Exceptions aux conventions

- `convention-api.md` : `app/api/mcp/route.ts` n'exporte que `POST` et laisse `requireMcpAuth` et le transport gérer leurs erreurs de protocole ; le
  `catch` ne couvre que le passage du jeton aux services. Les routes `app/.well-known/**` (hors `app/api/`) délèguent à Better Auth, comme `app/api/auth`.
- `convention-code-metier.md` : `features/mcp/repositories/read.ts` appelle `auth.api` (lecture du nom public du client OAuth), comme les repositories
  d'`accounts` ; `accounts/` porte `runAsUser`.

## Vérifié le 24/11/2026 (base et serveur locaux)

Parcours rejoué avec un vrai navigateur (Chrome piloté par Playwright), un client OAuth de test et un employé de test au rôle « Employé », tous
supprimés à la fin :

1. l'adresse d'autorisation renvoie sur `/connexion` avec la requête signée ; la connexion répond `{ redirect: true, url: "/autorisation?…" }`
   (adresse **relative**) et la page d'autorisation s'ouvre ;
2. « Autoriser » renvoie au client avec un `code` et le bon `state` ; l'échange (PKCE, `resource`) rend un jeton **JWT**
   (`iss` = `…/api/auth`, `aud` = la ressource et `userinfo`, `azp`, 1 h) ;
3. `POST /api/mcp` avec ce jeton : `tools/list` rend `list_clients`, `list_clients` rend les 858 clients de la base locale (pagination, recherche,
   tri, plafond de 50 par page refusé par le SDK) ;
4. **compte archivé après l'émission du jeton** : le jeton reste valide mais l'accès tombe aussitôt (résultat d'outil `isError`, « Authentification
   requise. », HTTP 200) ; jeton falsifié, mauvaise audience : 401 ; sans jeton : 401 avec `WWW-Authenticate` vers
   `/.well-known/oauth-protected-resource/api/mcp`.

**Les six outils, vérifiés le 24/11/2026** sur le serveur de dev, avec un jeton Admin puis un employé de test au rôle « Employé » (supprimé) :
2 199 transactions et 858 clients lus ; filtres de statut, de mode, de secteur (« Nord » : 1 739), de catégorie et de recherche corrects ; tri par
total ; `get_client` et `list_client_transactions` cohérents (`contractCount` = total des transactions du client) ; un id inconnu rend
`isError` avec le message du service (« Client introuvable. ») sauf `list_client_transactions`, qui rend une page vide ; plafond de 50 par page,
statut inconnu et mode inconnu refusés par le schéma d'entrée. **Le rôle « Employé » lit clients et transactions, mais pas les secteurs ni les
marges** : son `get_filter_options` rend ces deux sections `null` (« Permission manquante : zone:read. »), donc un agent à ce rôle ne peut pas
filtrer par secteur ni par marge, seulement par statut, mode, catégorie, type de bien, client, bien et recherche. Ce n'est pas corrigé : le RBAC
(« une action autorisée s'applique à toutes les données ») reste la seule règle, à donner `zone:read` / `transaction-type:read` au rôle si on veut ces filtres.

Ce que ça a appris :

- `requireMcpAuth` exige la revendication **`azp`** et l'émetteur `…/api/auth` : un jeton signé à la main par `auth.api.signJWT` doit les porter
  (`overrideOptions.jwt.issuer`), le plugin `jwt` met sinon l'origine seule.
- Un client OAuth écrit à la main en base doit être **lié à la ressource** (`oauth_client_resource`), sinon l'autorisation répond
  `invalid_target`. Les clients enregistrés par le serveur (CIMD) le sont à l'enregistrement : **confirmé** avec Claude Code (24/11/2026), qui s'est
  enregistré par `https://claude.ai/oauth/claude-code-client-metadata` (client public, mode CIMD) et a été lié tout seul à la ressource.
- Le serveur de dev garde un état périmé après l'installation de paquets ou un changement de schéma : le redémarrer.
- `adminCreateOAuthClient` exige une session : pour un client de test, insérer la ligne dans `oauth_client` (et `oauth_client_resource`).

## Jeton personnel (Mon profil › MCP)

Une carte « Jeton MCP » dans l'onglet **MCP** de Mon profil laisse un employé **générer un jeton d'accès à son nom**, à coller dans un client MCP
(en-tête `Authorization: Bearer …`) : c'est `pnpm mcp:dev-token` pour les employés, sur n'importe quel serveur (démo, production).
`POST /api/v1/mcp-token` → `McpServicesImpl.createToken` → `McpWriteRepositoriesImpl.signAccessToken` (`auth.api.signJWT`, mêmes clés,
émetteur `…/api/auth` et audience que les jetons OAuth ; `azp` = `dynasty8-personal-token`, `jti` unique). Décidé le 24/11/2026 :

- **Durées : 1 h, 8 h (défaut), 24 h, 30 jours, 6 mois, 12 mois ou « Jamais »**, rien d'autre (`MCP_TOKEN_HOURS`, en heures : 1, 8, 24, 720, 4 320,
  8 760, 87 600 ; 6 mois = 180 jours, 12 mois = 365 jours). Elles étaient d'abord 1 h, 8 h et 24 h ; 30 jours, 6 mois, 12 mois et « Jamais » ont été
  ajoutés le 24/11/2026 à la demande du développeur. **« Jamais » vaut 10 ans** (`MCP_TOKEN_NEVER_HOURS`) et la carte le dit : un jeton sans `exp` est mal
  accepté par les bibliothèques de vérification, et 10 ans reste avant le 19/01/2038 (débordement des horodatages 32 bits). **Affiché une seule fois** (il vit dans l'état de la mutation du
  navigateur, « Masquer » l'efface) ; la réponse porte `Cache-Control: no-store`. La carte propose de copier le jeton et la commande
  `claude mcp add … --header "Authorization: Bearer …"`.
- **Adresse du serveur toujours visible, à copier** (24/11/2026) : en tête de la carte, avant toute génération. Elle vient de
  `McpServicesImpl.endpointUrl()` (`BETTER_AUTH_URL` + `/api/mcp`, c'est-à-dire `MCP_RESOURCE`), lue **côté serveur** par `page.tsx` et passée à l'onglet :
  `BETTER_AUTH_URL` n'est pas une variable publique, et **ce n'est volontairement pas `NEXT_PUBLIC_API_URL`**, qui peut différer (c'est l'adresse
  de l'API pour le navigateur, avec ou sans `/api` selon les fichiers) alors que l'audience du jeton, elle, est `MCP_RESOURCE` : une adresse affichée
  autre que celle-là ferait refuser le jeton. `endpointUrl` est publique (déjà annoncée par `/.well-known/oauth-protected-resource`), sans session.
  La carte prend **toute la largeur** de l'onglet (une seule colonne).
- **Permission `mcp:read` : elle commande tout l'accès** (27/11/2026). Aucun rôle par défaut ne la reçoit (`OPT_IN_RESOURCES`, cf.
  `rbac.md`) : seul le **rôle système** l'a d'office, sans ligne en base, tant qu'on ne l'accorde pas depuis la page Rôles. Le jeton garde
  ensuite **les droits du rôle, ni plus ni moins** : chaque outil exige en plus le droit de la donnée qu'il lit.
  - **`POST /api/mcp`** : `McpServicesImpl.handle` l'exige à **chaque requête**, d'où que vienne le jeton (OAuth, « Mon profil », `pnpm
    mcp:dev-token`) : **403** sans elle, **401** pour un compte archivé ou suspendu (auparavant, le protocole répondait et chaque outil
    refusait). Retirer le droit coupe donc aussi les jetons déjà émis ; le rendre les réactive jusqu'à leur expiration.
  - **Écriture** : `mcp:write` en plus (voir « Écriture ») ; un jeton déjà émis écrit dès que son rôle la reçoit, jusqu'à son expiration.
  - **`/autorisation`** : sans elle, la page affiche le motif et ne propose que « Revenir à l'application » (qui reçoit un refus). C'est un
    affichage : le serveur d'autorisation peut encore émettre un jeton (consentement déjà donné, appel direct), inutilisable sur `/api/mcp`.
  - **« Mon profil »** : elle montre l'onglet et `createToken` l'exige (403 sinon). Les droits sont vérifiés avant la saisie.
- **Pas de mot de passe redemandé** (choix de la personne qui pilote le projet, fait quand l'accès était en lecture seule : à revoir pour un
  rôle qui a `mcp:write`). Conséquence connue : quelqu'un qui détient une session
  ouverte peut générer un jeton qui **survit à « Se déconnecter de tous les appareils »** jusqu'à son expiration, **jusqu'à 10 ans pour « Jamais »**. À
  reconsidérer si le serveur devient public : un champ mot de passe dans la carte, comme la suppression du compte.
- **Pas de révocation un à un** : un jeton est un JWT sans état ; l'archivage ou la suspension du compte (vérifié : accès refusé
  tout de suite, jeton encore valide) et le retrait de `mcp:read` à son rôle (27/11/2026) le coupent, ainsi que la rotation des clés de
  signature (`jwks`), qui invalide **tous** les jetons d'un coup. Avec des durées longues (6 mois, 12 mois, « Jamais »), un jeton perdu
  reste donc exploitable tant que le compte garde son accès (toujours, pour un rôle système, jusqu'à l'archivage du compte). Une liste de jetons et une révocation demanderaient une table : non faites.
- **Journal d'audit** : `account.mcp-token-created` (« Jeton MCP généré », ressource `account`, catégorie `account`, événement), sans le
  jeton ni la durée (la ligne ne dit donc pas si le jeton est permanent : à ajouter dans le `context` si le journal doit le montrer). La clé commence par sa ressource (règle du catalogue) : ce n'est donc pas `mcp.token-created`, qui aurait demandé une
  ressource `mcp` entière dans le journal. La ligne n'est écrite qu'**après** la signature.
- Vérifié le 24/11/2026 : service sur la vraie base (jeton de 60 min, 480 par défaut, 2 h refusée, accepté par `/api/mcp` avec les droits
  du rôle « Employé », accès coupé à l'archivage, aucune trace du jeton dans le journal) et tests de la route et de la carte.
  **Route HTTP et carte dans un navigateur : non vérifiées en direct** (le serveur de dev gardait une ancienne version du module).

## Jeton plus court (reporté)

Demandé le 27/11/2026, **reporté : on y reviendra plus tard**. Rien n'est codé, aucune migration ; ce qui suit est une proposition, à
valider avant de commencer.

- **Constat** : le jeton personnel est un JWT d'environ 490 caractères. Retirer `jti` et `scope` et raccourcir `azp` ne descend qu'à environ 380
  (estimations calculées avec une adresse locale). Le JWT ne se convertit pas en une valeur courte (il porte le compte, l'expiration et la
  signature), et 32 **bits** (environ 4,3 milliards de valeurs) se devineraient par force brute.
- **Proposition** : un jeton aléatoire, `d8_` suivi de 32 **octets** en base64url, soit 46 caractères.
  - Table `mcp_tokens` : compte (supprimé avec lui), empreinte SHA-256 (unique), expiration, date de création. Le jeton n'est jamais enregistré.
  - `createToken` écrit l'empreinte et rend le jeton une fois ; durées (« Jamais » comprise), `mcp:read` et journal d'audit inchangés.
  - `POST /api/mcp` : un jeton `d8_` est cherché en base, tout autre passe par `requireMcpAuth` (OAuth, jetons déjà émis, `mcp:dev-token`) ;
    les refus pour compte archivé, suspendu ou sans `mcp:read` restent les mêmes.
- **Plutôt que `@better-auth/api-key`** (documentation lue le 27/11/2026) : par défaut, la durée est bornée de 1 à 365 jours (1 h, 8 h et
  « Jamais » en sortent) et la limitation de débit est active ; réglable, mais une dépendance de plus pour un besoin simple.
- **Effet de bord** : supprimer la ligne révoque le jeton, ce qui est impossible aujourd'hui. Aucun bouton prévu.
- **À la reprise** : attendre un « go », puis brancher (`feat/jeton-mcp-court`) depuis `dev`, une fois `mcp:read` fusionnée (PR #75), sinon
  depuis `feat/permission-mcp`.

## Essayer en local

Le serveur de dev tourne (`pnpm dev`) et `.mcp.json` porte l'entrée `dynasty8` (jeton en en-tête `Authorization`, lu dans
`DYNASTY8_MCP_TOKEN`), que Claude Code propose d'approuver au prochain lancement de `claude` (un `claude` déjà ouvert ne relit pas le fichier : le
relancer). Elle s'appelait `dynasty8-token` à côté d'une entrée OAuth `dynasty8`, retirée de `.mcp.json` le 24/11/2026.

Le compte utilisé doit avoir **`mcp:read`** (un rôle système l'a d'office), sinon `/api/mcp` répond 403.

1. **Par jeton (outils seuls, sans navigateur)** : `export DYNASTY8_MCP_TOKEN=$(pnpm -s mcp:dev-token prenom.nom@dynasty8.us 60)` dans le
   terminal d'où part `claude`. Le jeton est signé comme ceux du serveur d'autorisation (clés, émetteur, audience, `azp`), valable 60 minutes
   (24 h au plus), et **les droits restent ceux du rôle du compte**. Même jeton pour MCP Inspector (`npx @modelcontextprotocol/inspector`,
   transport « Streamable HTTP », en-tête `Authorization: Bearer …`). Vérifié : sortie standard = le jeton seul, `list_clients` rend les 858 clients.
2. **Par OAuth (parcours réel)** : `.mcp.json` ne le porte plus, l'ajouter soi-même.
   `pnpm mcp:dev-client` (une fois, idempotent) crée le client OAuth de développement (`dynasty8-dev-claude-code`, public, PKCE) lié à la
   ressource MCP ; **refusé hors d'une base locale** (`database/dev/mcp-dev.ts` lit l'hôte de `DATABASE_URL`). Puis
   `claude mcp add --transport http --client-id dynasty8-dev-claude-code --callback-port 8765 dynasty8-oauth http://localhost:3000/api/mcp`, et
   dans Claude Code : `/mcp`, « dynasty8-oauth », s'authentifier ; le navigateur s'ouvre sur `/connexion`, puis `/autorisation`. Ce parcours a été
   **essayé avec Claude Code le 24/11/2026** par l'ancienne entrée (`list_clients` a lu les clients) ; la commande `claude mcp add` ci-dessus
   n'a pas été rejouée. Claude Code sait aussi s'identifier par sa propre adresse (CIMD, voir plus haut), sans le client de développement.
3. Sans jeton : `curl -i -X POST http://localhost:3000/api/mcp …` rend 401 avec `WWW-Authenticate` ; les routes `/.well-known/…` rendent 200.

`.mcp.json` est versionné : sans serveur de dev, cette entrée s'affiche « échec de connexion » chez les autres développeurs.

## Essayé avec Claude et ChatGPT

**Claude et ChatGPT fonctionnent** avec le serveur (essai du développeur, 24/11/2026). Comme le serveur n'accepte pas l'enregistrement dynamique
(DCR), cela confirme qu'ils passent par l'identité publiée de leur client (CIMD) ou par un client déclaré ; **les détails de cet essai ne sont pas
consignés** (adresse publique utilisée, mode d'enregistrement de ChatGPT, offre) : à noter ici.

## À vérifier (non testé)

- Le refus par « Refuser », un rôle sans `client:read` (couvert par un test unitaire, pas sur la base), l'expiration et le renouvellement du jeton
  (`offline_access`).
- **CORS** des routes de découverte et du jeton pour les clients qui tournent dans un navigateur (MCP Inspector).
- `/connexion` renvoie un employé déjà connecté vers le tableau de bord (`isAlreadyLogged`) : un parcours OAuth avec `prompt=login` ne doit pas y passer.
- Offres : une source dit que ChatGPT Plus et Pro n'acceptent que des serveurs en lecture seule ; **ce n'est plus le cas depuis le 27/11/2026**,
  à réessayer avec ChatGPT ; offres de Claude non vérifiées.

## Points ouverts

- Jeton personnel plus court : reporté (voir « Jeton plus court »).
- Journal d'audit des appels de l'assistant (les lectures ne sont pas journalisées aujourd'hui) ; retrait d'un accès (liste et révocation des consentements).
- Accès limités (scopes propres au MCP) ; limitation de débit de la route ; données partagées avec le fournisseur du modèle (noms, téléphones des
  clients ; depuis le 27/11/2026, fiches des employés, IBAN et date de naissance compris).
- Marquer dans le journal les modifications faites par un assistant.
