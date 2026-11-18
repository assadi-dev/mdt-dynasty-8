# Décisions

Journal des choix techniques et produit pris pendant le développement de Dynasty 8 V2.
Une fiche par sujet : on y retrouve **ce qui a été décidé, pourquoi, et où c'est dans le code**,
sans relire l'historique des conversations.

Trois dossiers voisins, trois rôles différents :

| Dossier | Contenu |
|---|---|
| `decisions/` (ici) | choix techniques et produit transverses, avec leur justification |
| `maquette/decisions/` | choix de design **par écran** (IDs de frames Pencil) |
| `.claude/rules/` | conventions de code à appliquer (structure des pages, features, API) |

## Fiches

| Fiche | Sujet | Statut |
|---|---|---|
| [biens-d-exception.md](biens-d-exception.md) | Biens d'exception de l'accueil : table à part (5 positions garanties par la base, la 1ʳᵉ est la grande carte), publication d'un bloc, lecture publique, filtres visibles | serveur, lecture publique et page du back-office en place (06/11/2026) ; comparaison à la trame `St06k` à faire |
| [catalogue-des-biens.md](catalogue-des-biens.md) | Catalogue public `/properties` : bien « catalogué » (en ligne, avec une photo), route publique `GET /api/v1/properties/catalog` (projection sans prix, tri `createdAt` / `name`, `availableTotal`), préchargement infini côté serveur, filtres dans l'URL appliqués à « Valider », champs partagés avec la Galerie | en place (06/11/2026) ; libellés à revérifier sur la maquette, animations à faire |
| [fiche-du-bien.md](fiche-du-bien.md) | Fiche publique `/properties/[id]` : lecture dédiée `catalogDetail` + route publique `GET /api/v1/property/[id]/catalog` (projection sans adresse ni caractéristiques, prix isolés), même 404 pour un bien inconnu / supprimé / hors ligne / sans photo / id mal formé, `cache` de React, préchargement, galerie `react-photo-view`, biens similaires mockés | en place (06/11/2026) ; mise en page à vérifier sur `HJoQI`, biens similaires à brancher |
| [galerie.md](galerie.md) | Galerie de l'accueil : catégories de biens retenues, biens ordonnés, publication d'un bloc, lecture publique | serveur et page du back-office en place (05/11/2026) ; branchement de l'accueil à faire |
| [rbac.md](rbac.md) | Rôles hiérarchisés, permissions `resource:action`, vérification côté services | socle en place ; clés de suspension tranchées le 31/10/2026 (cf. comptes.md) |
| [page-roles.md](page-roles.md) | Page « Rôles & permissions » : panneau des rôles, liste en cascade + récapitulatif, brouillon par rôle, création / duplication (position « juste sous »), suppression avec réaffectation, règles de rang côté serveur, écarts avec la maquette | en place (24/10/2026) ; déplacement d'un rôle et audit à faire |
| [premier-admin.md](premier-admin.md) | Création du premier Admin (page `/creer-admin` ou seed) et connexion immédiate | en place |
| [action-bar.md](action-bar.md) | Barre d'actions flottante pour les sélections multiples | installée, pas encore utilisée |
| [toast.md](toast.md) | Notifications éphémères (Base UI Toast) | installé, pas encore utilisé |
| [employes.md](employes.md) | Fiche employé : table, lien avec le compte (créé et supprimé avec la fiche, Better Auth appelé par le service), grade via le compte, secteurs, photo, IBAN, règles de rang et du dernier Admin | services en place ; routes de lecture et de création, tableau de la page en place ; actions à faire ; vérification de l'identifiant, copie de l'email, préfixe de téléphone 555-, ordre des actions de ligne (23/10/2026) |
| [comptes.md](comptes.md) | Page Comptes : vue « accès » des membres (liste, suspendre / lever, rôle, mot de passe généré, déconnecter partout, modifier, supprimer ; actions groupées ; « Tout déconnecter »), fenêtres partagées avec Employés, clés `account:suspend` / `unsuspend` | liste et actions en place (31/10/2026) ; panneau de détail à faire |
| [data-table.md](data-table.md) | Tableau partagé `DataTable` (TanStack Table v9) : mode serveur, état dans l'URL (`useDataTable`), en-tête collé, tri, colonnes masquables, recherche, sélection, ligne cliquable, squelette, colonne d'actions en composants | en place, utilisé par Employés |
| [pagination.md](pagination.md) | Brique `features/paginations` : DTO de liste générique, clauses SQL (recherche mot par mot, tri, filtres, départage), config par repository ; contrat HTTP du projet conservé | en place, utilisée par `employees` ; `clients` et `properties` à migrer |
| [api-et-requetes.md](api-et-requetes.md) | Données par routes API + TanStack Query : structure des routes, pagination, hooks, services, textes | règles écrites, appliquées à `clients` |
| [decorateurs.md](decorateurs.md) | Décorateurs d'intérieur : champs de la V1, photo facultative (`photoId`, lisible sans compte), routes, page du back-office en trois étapes (tableau + panneau, droits, suppression, fenêtre d'ajout / modification en trois étapes, « Changer la photo »), page publique `/decorators` (défilement infini, projection sans coordonnées, `GET /api/v1/decorators/catalog`) | en place (31/10/2026, page publique le 06/11/2026) ; trame de la page publique à vérifier |
| [recadrage-photo.md](recadrage-photo.md) | Recadrage 3:4 d'une photo avec aperçu (`react-advanced-cropper`) : hook `usePhotoCropper`, composant `PhotoCropperField`, envoi `uploadPictureApi`, mode d'emploi pour Employés et « Mon profil » | en place (31/10/2026), utilisé par les décorateurs ; Employés et « Mon profil » à brancher |
| [clients.md](clients.md) | Clients de l'agence : champs, suppression douce, CRUD, liste paginée, suppression multiple | schéma, service, routes API, hooks et page en cartes branchés sur l'API réelle |
| [types-et-categories-de-biens.md](types-et-categories-de-biens.md) | Types de biens (visibilité, seed V1 ; plus de `position` depuis le 05/11/2026) et catégories de biens : nom unique, suppression douce, CRUD, routes, permissions | tables, services, routes API, seed et page de gestion en place |
| [page-types-et-categories.md](page-types-et-categories.md) | Page « Types et catégories » (`/dashboard/property-types-and-categories`) : onglets Types / Catégories dans l'URL, tableau partagé, interrupteur de visibilité par ligne, action groupée « Visible » (fenêtre à interrupteur Oui / Non, `POST /property-types/visibility`), suppression groupée, ressource RBAC `manage-property-types-and-categories` | en place (05/11/2026), branchée sur l'API réelle ; migration `0026` à appliquer, vue mobile en cartes à faire |
| [types-de-transaction.md](types-de-transaction.md) | Types de transaction (nom, valeur décimale négative permise, seed V1) : nom unique, ordre de création, CRUD, routes, permissions | table, service, routes API et seed en place ; valeurs à fournir, pas de page ni de hooks |
| [transactions.md](transactions.md) | Locations et ventes : table `transactions`, liens `restrict`, vendeur = fiche employé, marge et taxes (fixes ou en pourcentage) figées en JSON, prix et total recalculés par le serveur, statuts, contraintes | table, service, routes API et tests en place ; page `/sales-locations` branchée |
| [statistiques-revenus.md](statistiques-revenus.md) | Suivi des transactions pour les stats : table `transaction_stats` (une ligne par transaction, copies, début / fin, jours écoulés, cumul des loyers `total × (jours + 1)`), fin du contrat sur tout statut autre qu'« En cours » ou la suppression, mise à jour par le service et par un cron | décidé le 01/11/2026 ; table, peuplement, écriture par `transactions` faits, cron à faire |
| [kpis-du-dashboard.md](kpis-du-dashboard.md) | Indicateurs du tableau de bord : `GET /api/v1/dashboard/kpis`, session seulement, périmètre selon `dashboard:read-team-stats`, période facultative `from` / `to` sur `startedAt` (sans période : tout), revenu calculé depuis les dates du contrat |
| [liste-des-locations-ventes.md](liste-des-locations-ventes.md) | Page `/sales-locations` : tableau (colonnes à deux lignes, statuts colorés), recherche, panneau de filtres (catégorie du bien, type, statut), suppression ligne et groupée, écarts avec la maquette | tableau, recherche, filtres, suppression, ajout et modification en place |
| [formulaire-locations-ventes.md](formulaire-locations-ventes.md) | Fenêtres « Ajouter » (3 étapes : client/bien/taxes, transaction, récapitulatif au prix détaillé) et « Modifier » (statut, clés, facture) : client à recherche côté serveur, biens en ligne groupés par type de propriété (route `property-options`), taxes en combobox à choix multiples, type → prix du bien, prix négocié, aperçu du total | en place, testées (jsdom), pas vérifiées dans un navigateur ; modification non dessinée |
| [page-charges.md](page-charges.md) | Page « Marges, taxes et secteurs » (`/dashboard/margin-and-taxes`, ex-« Charges » puis « Marges et taxes ») : onglets Marges / Taxes / Secteurs dans l'URL, tableau partagé, simulateur (prix de base dans `core/pricing.ts`), formulaires en fenêtre, calcul arrondi au dollar, droits par onglet | en place, branchée sur l'API réelle (24/10/2026) ; vue cartes mobile à faire |
| [taxes.md](taxes.md) | Taxes de l'agence (nom, type fixe ou pourcentage, valeur entière, description facultative) : valeur bornée selon le type (100 % au plus, ou un montant en $), filtre par type, nom unique, suppression douce, CRUD, recherche dans le nom et la description, routes, permissions `tax:*` | table, service, routes API, droits et page en place (24/10/2026), type le 04/11/2026 ; le calcul des transactions en tient compte |
| [zones.md](zones.md) | Zones : table `zones` (nom unique parmi les non supprimées, casse ignorée ; description facultative), feature `zones/` (CRUD, liste paginée, suppression multiple), ressource RBAC `zone`, seed des zones Nord et Sud, affectation des employés (plusieurs-à-plusieurs, `employee_zones`) | table, service, seed, affectation des employés, routes API et onglet « Secteurs » en place (10/11/2026) ; rattachement aux types de transaction proposé, pas codé |
| [biens.md](biens.md) | Éditeur de bien en quatre étapes (`/properties/editor`, `/[id]`) : socle des étapes (validation, animations Motion, aperçu), lien « Ajouter un bien », données simulées | socle des étapes, étapes 1 à 3 en place, étape 4 (photos) à venir ; formulaire sur données simulées, table et routes API faites (voir `table-properties.md`) |
| [reprise-des-biens-v1.md](reprise-des-biens-v1.md) | Reprise des biens de la V1 : une variante active = un bien V2, supprimés non repris, description TipTap gardée, accroche reprise / tirée de la description / générée, export vers `import-v2/` (un dossier par bien, photos + `property.json`) par `pnpm db:export-v1` | export fait (18/11/2026) ; import en base à faire (colonne `description` en JSON, traçabilité, chemin sans permission) |
| [table-properties.md](table-properties.md) | Table `properties` : coffre à trois états, mode de commercialisation, prix à 0, `mapView` en jsonb (repère, centre, zoom, sans arrondi), couverture = photo en position 1 ; règles du service, caractéristiques reportées | table, migration, feature et routes en place ; formulaire encore sur le mock |
| [biens-disponibles.md](biens-disponibles.md) | Page « Biens disponibles » : la gestion de la disponibilité, la liste des Biens (tous les biens, quel que soit leur état) sans « En ligne » ni actions (mêmes composants, `scope="available"`), `GET /available-properties` sous `available-properties:read`, colonne « Disponible » sous deux permissions, cartes partagées en slots (`components/shared/Properties/`), grille à deux colonnes sur mobile | en place (24/10/2026) |
| [liste-des-biens.md](liste-des-biens.md) | Page `/properties` en tableau ou en cartes : `DataTable` branché sur `GET /properties`, barre d'outils de la maquette (recherche, sélecteur de vue, panneau « Filtres » à cinq listes avec brouillon + « Appliquer », « Colonnes », « Ajouter ») | barre d'outils, filtres, cellules (vignette + image de secours, interrupteurs, menu « ⋮ »), actions groupées (état + suppression), menu « Colonnes » et **vue cartes à défilement infini** (`?vue=cartes`) en place |
| [photos-des-biens.md](photos-des-biens.md) | Feature `property-photos` : liaison ordonnée vers `medias`, couverture = première photo, retrait doux restaurable 30 jours, routes | en place, testée sur une base de test ; pas branchée au formulaire, ni `storage` |
| [photos-formulaire.md](photos-formulaire.md) | Étape 4 du formulaire de bien : dépôt par Uppy, glisser par Swapy, un seul composant `PhotoUploader`, la première photo est la couverture, accessibilité, licence de Swapy | en place ; photos locales en attendant `storage` |
| [carte.md](carte.md) | Carte de Los Santos (`GtaMap`, Leaflet) : repères en coordonnées du jeu, tuiles atlas, ce qui est repris du POC | en place, utilisé par l'étape 2 ; tuiles et noms de rues chargés depuis GitHub |
| [loader-spinner.md](loader-spinner.md) | Spinner de chargement unique `LoaderSpinner` (`components/shared/Icons/`), remplace `Loader2Icon` partout | en place |
| [modales.md](modales.md) | Fenêtre unique de l'app (`ModalProvider`), contenus formulaire et confirmation, verrou pendant l'envoi | en place, appliquée à `clients` |
| [stockage-s3.md](stockage-s3.md) | Feature `storage` : service S3 transverse (`put`, `putMany`, `remove`, `removeMany`, `read` en flux par plage, `presign`, `clear`, `delete` du bucket), gardes, erreurs, deux pièges du SDK trouvés sur MinIO | en place, testée sur MinIO ; aucune route propre |
| [reception-des-fichiers.md](reception-des-fichiers.md) | Feature `uploads` : `POST /api/v1/upload` reçoit un fichier d'Uppy et l'écrit dans `chunk/{timestamp}/{timestamp}.{ext}`, rend la clé ; extension tirée du type MIME, deux envois simultanés sans collision | première étape en place ; pas encore sur S3 ni dans `medias`, Uppy pas branché |
| [medias.md](medias.md) | Table unique des fichiers (clé S3, taille, type) référencée par les entités ; lecture d'un fichier en flux et par morceaux (`GET /api/v1/media?key=`, `Range` → 206, vidéos comprises) | table, feature et route de lecture en place ; photos des biens pas encore servies par cette route |
| [profil.md](profil.md) | Page « Mon profil » : onglets, données réelles vs simulées, changement d'email et de mot de passe | en place, fiche RH et journal simulés |
| [trombinoscope.md](trombinoscope.md) | Page Trombinoscope : cartes portrait, route `GET /api/v1/employees/team` (session seule, aucune donnée RH), tri par rang puis nom, recherche sans IBAN, numéro à copier, grille responsive | en place, branchée sur l'API réelle ; permission à confirmer, menu « … » non fait |
| [liens-utiles.md](liens-utiles.md) | Page « Liens utiles » : liens personnels et liens publics de la direction (en tête), modale Titre / Description (50 max) / Lien, filtre par type, sélection multiple et suppression groupée de ses liens personnels, switch Public selon la permission, navigateur intégré (iframe, adresse en lecture seule, historique du site, `http://` bloqué) et ses limites, permissions `link:*`, table `bookmarks` | pages, serveur et routes API en place (23/10/2026) ; migration 0015 à appliquer |
| [layout-back-office.md](layout-back-office.md) | Shell du back-office : sidebar animée, topbar collante, menu hamburger mobile, routes en constantes | en place |
| [identite-du-site.md](identite-du-site.md) | Favicon et icônes tirés de `public/logo.png` sans le texte, manifest PWA (icônes, captures large / étroite, `start_url: "/"`), `robots.txt` + `noindex` (seules les pages publiques indexables), image Open Graph / Twitter (fond OpenArt + logo complet), fond `lux-ink` de `html` / `body` (rebond macOS) | en place (02/11/2026, PR #22 ; complété le 03/11/2026) ; certificat HTTPS de la démo (Traefik), `BETTER_AUTH_URL` de prod et description de `/connexion` à régler |

## Format d'une fiche

```
# Titre
Statut · Date · Code concerné
## Décision          ce qui est acté, en peu de lignes
## Pourquoi          la raison, seulement si on la connaît
## Règles            comment l'appliquer au quotidien
## Où dans le code   fichiers et symboles
## Points ouverts    ce qui reste à trancher ou à faire
```

Règles de tenue :

- Une décision change → on **met à jour la fiche** (et sa date), on n'empile pas de contradictions.
- Une raison inconnue n'est pas inventée : elle est notée « non consignée ».
- Un nouveau sujet = un nouveau fichier `kebab-case.md`, ajouté au tableau ci-dessus.
