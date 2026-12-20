# État du repo (16/10/2026)

- Socle auth + RBAC en place ; pages de connexion et de création du premier Admin faites.
  Page « Mon profil » faite (changement de mot de passe et d'email réels, fiche employé en
  base — cf. `decisions/employes.md` ; journal d'activité **réel** depuis le 22/11/2026, cf.
  `decisions/profil.md`). Le premier Admin se crée avec sa fiche employé, en deux étapes
  (cf. `decisions/premier-admin.md`). Page « Trombinoscope » faite : cartes portrait, route
  `GET /api/v1/employees/team` (session seule, aucune donnée RH), tri par date de création décroissante (les derniers arrivés d'abord ; `orderBy=rank` reste possible) ; un clic sur une carte ouvre la fiche du membre (la fiche entière demande `employee:read`) — cf. `decisions/trombinoscope.md`. Page « Comptes » (`/admin/accounts`) faite : liste `GET /api/v1/accounts` (`account:read`), « Créer un compte » (fenêtre d'ajout d'Employés), suspendre / lever (fenêtres d'Employés), attribuer un rôle, mot de passe généré (`POST /api/v1/employee/[id]/password`), déconnecter tous les appareils (`POST /api/v1/employee/[id]/revoke-sessions`), modifier (fenêtre d'Employés), supprimer (compte supprimé, fiche archivée), actions groupées (suspendre, lever, attribuer un rôle — `POST /api/v1/employees/role` —, déconnecter — `POST /api/v1/employees/revoke-sessions` —, supprimer) et « Tout déconnecter » (`POST /api/v1/employees/revoke-all-sessions`) ; pas encore de panneau de détail — cf. `decisions/comptes.md`. Feature `clients` en place :
  schéma, repositories, service CRUD + suppression multiple, routes API, hooks TanStack Query et
  page `/clients` en cartes (BO V4, trame `ntHuv`) et fiche `/clients/[id]` (vue bento, trame `G5XW7D`)
  branchées sur l'**API réelle** (ajout, modification, suppression en base ; contrats et documents
  encore fictifs ; mock via `NEXT_PUBLIC_USE_CLIENTS_MOCK=true`) — cf. `decisions/clients.md` et
  `maquette/decisions/bo-clients.md`. Features `property-types` (types de biens, seedés par
  `pnpm db:seed`) et `property-categories` en place : tables, services CRUD, routes API, et la page `/dashboard/property-types-and-categories`
  (onglets Types / Catégories, tableau, interrupteur de visibilité sur chaque onglet, actions groupées « Visible » et « Supprimer », ressource RBAC
  `manage-property-types-and-categories`) ; la table des types n'a plus de `position` (migration `0026`, l'ordre d'affichage est géré
  ailleurs : les listes trient par nom) — cf. `decisions/types-et-categories-de-biens.md` et `decisions/page-types-et-categories.md`. Même
  chose pour `transaction-types` (types de transaction, seedés ; valeurs à fournir) — cf.
  `decisions/types-de-transaction.md`. Feature `zones` (secteurs) en place (10/11/2026) : table, service, routes API `/api/v1/zone(s)` et onglet « Secteurs » de la page « Marges, taxes et secteurs » (tableau, recherche, tri par nom ou date d'ajout, ajout, modification, suppression, actions groupées ; Patron : contrôle total `zone:*`) — cf. `decisions/zones.md` et `decisions/page-charges.md`. Tables `properties` et `property_photos` (migration `0008`),
  features `properties` et `property-photos` (CRUD, liste filtrée, ordre — la première photo est la couverture —, restauration sous
  30 jours) et leurs routes API en place ; le formulaire d'ajout de bien (ses quatre étapes sont faites, la dernière, les photos, avec Uppy et Swapy : `decisions/photos-formulaire.md`) appelle l'**API réelle** (les mocks de `properties/mocks/` ne servent qu'aux tests, aucune variable d'environnement ne les active) ; il envoie ses photos au clic sur « Publier le bien » (fenêtre d'attente sans
  fermeture, une requête par photo, id du média rendu par la route), puis crée le bien en une requête ; la modification d'un bien pose de même sa liste entière de photos (`PATCH /property/[id]` avec `photos`, une transaction côté `property-photos`, adresses signées à la lecture) — cf.
  `decisions/photos-formulaire.md`, `decisions/table-properties.md` et `decisions/photos-des-biens.md`. La page `/properties` (liste des biens, vue tableau par défaut : `DataTable` branché sur `GET /api/v1/properties`) a sa barre d'outils, son panneau « Filtres » (cinq listes, brouillon puis « Appliquer »), ses cellules (vignette avec image de secours, interrupteurs Disponible / En ligne, menu « ⋮ ») et les actions groupées (disponible / indisponible, visible / masqué, suppression ; `POST /api/v1/properties/available` et `/online`), et sa **vue cartes** à défilement infini (`?vue=cartes`) — cf. `decisions/liste-des-biens.md` et `maquette/decisions/bo-biens.md`. La feature
  `transactions` (locations et ventes : table `transactions`, marge et taxes figées en JSON, total recalculé par le serveur, routes
  `/api/v1/transaction(s)`) est en place côté serveur, et la page `/sales-locations` affiche le tableau (recherche, filtres, suppression), avec la fenêtre d'**ajout en 3 étapes** (client / bien / taxes, transaction, récapitulatif au prix détaillé), reprise par la **modification** (préremplie, tout se corrige sauf le vendeur et la date ; marge et taxes non changées gardent leurs taux) — cf.
  `decisions/transactions.md`, `decisions/liste-des-locations-ventes.md`, `decisions/formulaire-locations-ventes.md` et la maquette de la fenêtre d'ajout (`maquette/decisions/bo-locations-ventes.md`). Le service
  S3 (`features/storage` : `put`, `putMany`, `remove`, `removeMany`, `exists`, `existsMany`, `presign`, `clear`, `delete` du bucket, testé sur MinIO) est en
  place, sans route propre — cf. `decisions/stockage-s3.md`. La feature `medias` (`create`, `getById`,
  `getByKey`, `getFileByKey`, `delete`, `deleteMany`, `deleteByKey`, `deleteManyByKeys`, `deleteWithFileByKey`,
  `deleteManyWithFilesByKeys`) est en place ; `GET /api/v1/media?key=…` rend le contenu d'un fichier **en flux et par morceaux** (`Range` → 206, vidéos comprises, `StorageServices.read`) ; **publique pour les photos des biens en ligne et celles des décorateurs** (le catalogue), session exigée pour tout autre fichier ; la route d'envoi l'appelle (`create` après `putMany`,
  pour les seuls fichiers écrits) — cf. `decisions/medias.md`. La route
  `POST /api/v1/upload/pictures?prefix=<dossier>` (multipart, un ou plusieurs fichiers ; `prefix` = une valeur de
  `S3_STORAGE_PREFIXES`, `core/storage.ts` : `photos/decorators`, `photos/properties`, `photos/employees`, `photos`…) envoie les photos
  directement sur S3 par `putMany` et rend `{ success, fail }` avec les clés `{dossier}/{timestamp}.{ext}`
  (`photos/decorators/1760875200000.jpg`) ; le circuit par le disque de la feature
  `uploads` (`chunk/`) n'est plus appelé par la route — cf. `decisions/reception-des-fichiers.md`. Feature
  `decorators` en place côté serveur (31/10/2026) : table `decorators` (migration `0021`), CRUD, photo facultative
  (`PATCH /decorator/[id]/photo`), suppression multiple, routes `/api/v1/decorator(s)` ; `GET /api/v1/decorators` (fiche entière, coordonnées comprises) se lit sans compte et sert le back-office ;
  la page publique **`/decorators`** (06/11/2026 : panneau de recherche (500 ms après la frappe) et de tri (4 choix, les plus récents par défaut), état dans l'URL, défilement infini, préchargée, trame à vérifier) lit `GET /api/v1/decorators/catalog`, publique, en projection `PublicDecorator` sans coordonnées, dont la recherche ne porte que sur le prénom, le nom et le type de décoration ; un clic sur une carte ouvre la fenêtre du décorateur, qui lit sa fiche à la demande par `GET /api/v1/decorator/[id]/catalog` (publique, **coordonnées comprises** depuis le 11/11/2026, absentes des listes) ; la page du back-office
  `/dashboard/decorators` (tableau `DataTable` + panneau de détail, **API réelle**, mock via
  `NEXT_PUBLIC_USE_DECORATORS_MOCK=true`) lit la liste et supprime (ligne, panneau, sélection) ; l'ajout et la
  modification (une seule fenêtre en quatre étapes, recadrage de la photo avec aperçu, réalisations en dernière étape) et « Changer la photo »
  (fenêtre dédiée) sont faits — trame validée :
  `maquette/decisions/bo-decorateurs.md`, cf. `decisions/decorateurs.md`. Réalisations (20/12/2026, terminées) : table `decorator_works` (migration `0039`), `listWorks` / `replaceWorks`, `worksCount`, fichiers effacés à la suppression d'un décorateur, routes `GET` / `PATCH /decorator/[id]/works` ; à l'écran, la colonne « Réalisations », la fiche (mosaïque, visionneuse) et « Gérer les images » (envoi, ordre, retrait), l'avertissement à la suppression et, au catalogue, « Voir les réalisations » en lecture seule dans la fenêtre d'un décorateur (images publiques) — `docs/plan-realisations-decorateurs.md`.
- Feature `client-documents` en place (10/11/2026) : table `client_documents` (migrations `0030` et `0031`, titre et description nullable), la vue
  `clients_with_counts` compte `documentCount` ; routes `GET /api/v1/client/[id]/documents`, `POST …/document` (un fichier : PNG, JPG, WebP, AVIF,
  PDF, 5 Mo, sans recadrage) et `DELETE …/document/[documentId]` (`client:read` / `client:update-documents`). L'onglet Documents de la fiche `/dashboard/clients/[id]`
  (**API réelle**, trame `o4kbD`) liste les fichiers en bento (recherche, pagination), l'ajout est une fenêtre **multiple (10 fichiers au plus) en 2
  étapes** (fichiers, puis titre et description de chacun ; clic extérieur désactivé), un clic sur une carte ouvre l'aperçu (image dans la visionneuse
  `react-photo-view`, PDF dans un lecteur à pages continues avec zoom, responsive, par `react-pdf`, avec `pdfjs-dist` en dépendance directe) avec « Supprimer » — cf. `decisions/documents-des-clients.md` (fenêtres à dessiner dans la maquette).
- Feature `gallery` en place (05/11/2026) : tables `gallery_categories` et `property_galleries` (migration `0025`),
  catégories = `property_categories` (10 max, 10 biens chacune), publication d'un bloc (`PATCH /api/v1/gallery`), lecture du
  back-office (`GET /api/v1/gallery/manage`), choix de la page (`GET /api/v1/gallery/options`), lecture publique
  (`GET /api/v1/gallery`) ; la page `/dashboard/manage-catalog` (brouillon, glisser-déposer, fenêtres d'ajout, barre de publication,
  **API réelle**) est faite ; la section « La galerie » de l'accueil affiche la galerie publiée (lecture publique, mock optionnel par
  `NEXT_PUBLIC_USE_GALLERY_MOCK=true`) — cf. `decisions/galerie.md`.
- Feature `featured-properties` en place côté serveur (06/11/2026) : table `featured_properties` (migration `0029`, 5 positions
  garanties par la base, la 1ʳᵉ est la grande carte), publication d'un bloc (`PATCH /api/v1/featured-properties`), lecture du
  back-office (`…/manage`), choix de la page (`…/options`, catégories et types visibles) ; la section « Nos Biens d'Exception » de
  l'accueil lit les biens publiés (mock optionnel par `NEXT_PUBLIC_USE_FEATURED_PROPERTIES_MOCK=true`). La page
  `/dashboard/manage-property-exceptions` est faite (choix filtré par catégorie, type et nom, aperçu de la mosaïque, ordre par
  glisser-déposer, **API réelle**), à comparer à la trame `St06k` — cf. `decisions/biens-d-exception.md`.
- Catalogue public `/properties` fait (06/11/2026) : en-tête et compteur, barre de filtres (recherche + bouton « Filtres »
  qui ouvre un popover : listes de la Galerie de l'accueil + « Trier par », « Réinitialiser » / « Appliquer » ; état dans l'URL par nuqs, relu côté serveur par `createLoader`),
  grille de `PropertyGalleryCard` en **défilement infini** (première page préchargée côté serveur). Lecture **publique**
  `GET /api/v1/properties/catalog` (`PropertiesServicesImpl.catalogCollections`) : biens en ligne avec une photo, projection
  `{ id, name, status, coverUrl }` sans prix, tri `createdAt` / `name`, `availableTotal` — cf. `decisions/catalogue-des-biens.md`
  et `maquette/decisions/catalogue-biens.md` (libellés à revérifier, animations à faire).
- Fiche publique `/properties/[id]` faite (06/11/2026) : en-tête (nom, accroche, état, type, catégorie, prix isolés), galerie
  (photo principale + rail de 5 vignettes, « +N », visionneuse `react-photo-view` `PhotoSlider`), Description et Localisation
  (`GtaMap` interactive, centrée sur le repère) seulement si le bien en a, Biens similaires lus par `GET /api/v1/property/[id]/catalog/similar` (11/11/2026 : biens en ligne de la même catégorie ou du même type, jamais le bien lui-même ; 5 rendus, 4 montrés ; section masquée sans résultat) ; pas de
  section « Caractéristiques ». Lecture **publique** dédiée `GET /api/v1/property/[id]/catalog`
  (`PropertiesServicesImpl.catalogDetail`, même règle « bien catalogué ») ; lue une fois par requête (`cache` de React) pour
  `generateMetadata` et le préchargement ; **même 404** (`not-found.tsx`, `noindex`) pour un id inconnu ou mal formé, un bien
  supprimé, hors ligne ou sans photo — cf. `decisions/fiche-du-bien.md` et `maquette/decisions/fiche-bien-catalogue.md`
  (mise en page à vérifier sur `HJoQI`, animations à faire).
- Référencement du catalogue (07/12/2026, branche `feat/referencement`) : `/sitemap.xml`, titres et descriptions annonçant le
  serveur GTA RP, adresses canoniques, photo de couverture au partage d'une fiche, `/connexion` en `noindex`, cartes des biens
  d'exception liées à leur fiche, 404 du site en français, premières photos et entrée du Hero qui n'attendent plus ; reste le
  redimensionnement des photos — cf. `decisions/referencement.md`.
- Serveur MCP, premier essai (24/11/2026, branche `feat/serveur-mcp`) : route `POST /api/mcp` protégée par OAuth 2.1 (Better Auth 1.7.27),
  routes de découverte `app/.well-known/`, page `/autorisation`, six outils en lecture seule (`list_clients`, `get_client`, `list_transactions`, `get_transaction`, `list_client_transactions`,
  `get_filter_options`), migration `0038` ; **parcours complet et outils vérifiés en local** (navigateur, jeton, rôles Admin et Employé) ; **essayé avec Claude et
  ChatGPT : fonctionnel** (24/11/2026) ; carte « Jeton MCP » dans Mon profil › MCP — cf. `decisions/serveur-mcp.md`.
- Serveur MCP, employés et statuts (27/11/2026, branche `feat/mcp-employes-statuts`) : `list_employees` et `get_employee` (fiche complète, IBAN compris,
  sans adresse de photo), `grades` dans `get_filter_options`, et les deux premiers outils qui écrivent, `set_transaction_status` /
  `set_many_transactions_status` (`mcp:write` + `transaction:update`) ; vérifié sur une copie de la base locale, **pas encore avec un client réel** —
  cf. `decisions/serveur-mcp.md`.
- Feature `imports` en place (19/11/2026) : reprise des biens (`POST /api/v1/import/property` : retrouvés par leur nom, mis à jour ou créés) et des locations et ventes de la V1 par `POST /api/v1/import/transaction` (chaque transaction et chaque bien repris inscrit son ajout dans `audit_logs`, à sa date de création de la V1, créé ou mis à jour à la relance — 24/11/2026 : auteur = le vendeur pour une transaction, la session pour un bien ; les décorateurs et employés, créés par l'API ordinaire, datent leur ligne de la création imposée pour le rôle système ; permission `import:run`,
  **réservée au rôle système**), appelée par l'outil Tauri de `dynasty-backup/tools` ; idempotente, sans traçabilité des identifiants (les fiches se
  retrouvent par leur identité), vendeurs supprimés de la V1 repris en fiches archivées, clients « entreprise » — cf. `decisions/reprise-des-biens-v1.md`.
- `.env` a été versionné par le passé : ses secrets sont dans l'historique git et
  doivent être changés si le dépôt a été poussé.
- Pas encore implémentés : journal d'audit (depuis le 21/11/2026 la table `audit_logs`, le catalogue et le service d'écriture existent, les clients, les biens, les transactions et les comptes écrivent
  dans le journal (22/11/2026, les fiches des employés, les rôles, les secteurs, les marges, les taxes, les types et catégories de biens, les décorateurs, la galerie, les biens d'exception et les liens utiles compris : `employee.*`, `role.*`, `zone.*`, `transaction-type.*`, `tax.*`, `property-type.*`, `property-category.*`, `decorator.*`, `gallery.*`, `featured-property.*`, `link.*` : toute la couverture équipe et agence est faite ; les favoris personnels sont « privé », lus du seul rôle système) et « Mes activités » lit le journal (`audit-log:read`, composant partagé `AuditLogFeed`) ; la lecture du journal d'agence (`GET /api/v1/audit-logs`, `/audit-log/[id]`, permission `audit-log:read-all`) existe côté serveur, et la page `/admin/audit-logs` (tableau, filtres, fenêtre de détail, fil mobile) la lit depuis le 22/11/2026, sans restauration ni export : `decisions/historique-des-actions.md`), règle « dernier Admin » (à poser avec les
  actions supprimer / changer de rôle), création / blocage / reset de compte côté service.
- Points ouverts : comptes en attente de validation (`account:validate` ?), actions de
  Charges / Fournitures / Fourrière. (Ordre Nom/Prénom : tranché le 22/10/2026, voir
  `convention-code.md` règle 20.)

## Back-office — pages (sidebar de la maquette)

- **Tableau de bord** : Dashboard (KPIs, top 3, annonces), Trombinoscope.
- **Agence immobilière** : Biens, Biens d'exception (5 biens mis en avant, ordre fixe),
  Galerie (max 10 catégories × 10 biens ; un bien peut être dans plusieurs catégories),
  Locations - Ventes (tableau avec tri, colonnes masquables, filtres), Clients, Disponibilités.
- **Gestion de l'entreprise** : Employés, Marges, taxes et secteurs, Fournitures, Fourrière.
- **Administration** : Comptes, Rôles & permissions, Journal d'audit.
- **Mon profil** : infos, sécurité, activités, préférences (thème, déconnexion de tous les
  appareils, suppression de son compte).
