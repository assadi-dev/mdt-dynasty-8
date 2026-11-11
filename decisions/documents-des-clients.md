# Documents d'un client (vue Documents de la fiche)

**Statut** : en place (10/11/2026), branche `feat/fiche-client-documents`. Table, feature, routes API, onglet Documents de la fiche
(liste, recherche, pagination, ajout multiple, aperçu, suppression).
**Maquette** : `o4kbD` « BO Client Détail V4 - Documents » (ex-« Mandat perquisition », relevée dans `maquette/decisions/bo-clients.md`).
La fenêtre d'ajout et celle d'aperçu **ne sont pas dessinées** : leur forme est une décision de l'app (plus bas).

## Données

- Table `client_documents` (migrations `0030`, puis `0031` pour `description`) : `id`, `client_id`, `media_id` (**unique** : un fichier = un
  document), `title`, `description` (**nullable**, facultative), `...timestamps` (suppression douce). FK `restrict` vers `clients` et
  `medias`, index `(client_id, created_at)`. Le fichier est dans la table `medias` (cf. `medias.md`) : le document n'ajoute que son titre
  et sa description.
- La vue `clients_with_counts` compte maintenant `documentCount` (documents non supprimés du client) : la carte « N documents » de la
  liste et la fiche disent la vérité (c'était une constante 0). Les deux sous-requêtes de comptage ont des alias distincts
  (`contract_total`, `document_total`) : un `total` commun rendait le `coalesce` ambigu pour Postgres.
- Clé de stockage `documents/clients/{uuid}.{ext}` : un **UUID tiré par le serveur**, pas l'heure. `GET /api/v1/media?key=` sert tout
  fichier à qui a une session ; une clé qui ne se devine pas protège les documents d'un client de qui n'a pas le droit de les lire.
  L'extension vient du type MIME vérifié, jamais du nom envoyé.

## Feature `features/client-documents/`

`ClientDocumentsServicesImpl` : `collections(clientId, query)` (`client:read`), `create(clientId, dto)` et `delete(clientId, id)`
(`client:update-documents`, déjà au catalogue des permissions). Rien n'est ajouté au catalogue.

- **Formats** : PNG, JPG, WebP, AVIF, PDF (`CLIENT_DOCUMENT_MIME_TYPES`). **5 Mo** par fichier. **Pas de recadrage** : le fichier est gardé
  tel quel. Un seul schéma (`createClientDocumentSchema`) sert au formulaire et à l'API.
- **Ajout** : valide, vérifie que le client existe (`ClientsServicesImpl.getById`, avant d'écrire quoi que ce soit), écrit sur S3
  (`StorageServicesImpl.put`), crée la ligne `medias` puis le document. Si un des deux derniers échoue, le fichier est retiré du stockage
  et la ligne `medias` aussi (un nettoyage qui échoue ne remplace pas l'erreur d'origine).
- **Titre** facultatif : vide, il prend le nom du fichier sans extension. **Description** facultative : vide, elle n'est pas gardée (`null`).
- **Suppression** : retire le fichier du stockage **d'abord** (`MediasServicesImpl.deleteWithFileByKey`), puis supprime le document en
  douce : si le stockage est injoignable, le document reste et l'action se rejoue. Un fichier ou une ligne `medias` déjà absents ne bloquent
  pas. Un document d'un autre client, inconnu ou déjà supprimé : la même `NotFound`.
- **Liste** : paginée (5 par page dans la fiche), récents d'abord, `orderBy` `createdAt` ou `title`, la recherche (chaque mot) porte sur le
  titre, la description et le nom du fichier.

## Routes (`app/api/v1/(clients)/client/[id]/…`)

| Route                                                                        | Rôle                                                                                          |
| ---------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `GET …/documents?page&pageSize&search&orderBy&orderDirection`                | la page de documents (`Paginated<ClientDocument>`) ; client inconnu : page vide               |
| `POST …/document` (`multipart/form-data` : `file`, `title?`, `description?`) | ajoute **un** fichier, `201` ; `400` format / taille / fichier manquant, `404` client inconnu |
| `DELETE …/document/[documentId]`                                             | `204` ; `404`                                                                                 |

Le contenu du fichier se lit par la route existante `GET /api/v1/media?key=` (session exigée).

## Fenêtre d'ajout : multiple (10 fichiers au plus) et en 2 étapes

Demandé le 09-10/11/2026. Même construction que le formulaire des décorateurs (`FormStepper`, `StepTransition`, `useFormSteps`) :

1. **Fichiers** : zone de dépôt (celle des photos, `PhotoDropzone`, avec une icône de fichier et le message « maximum atteint »), la
   liste des fichiers choisis (croix pour en retirer), le décompte « 3 / 10 fichiers », et sous la zone la raison de chaque refus
   (format, plus de 5 Mo, doublon, onzième fichier). « Suivant » exige au moins un fichier valide.
2. **Informations** : pour **chaque** fichier, son titre (le nom du fichier en suggestion) et sa description, facultatifs.

- **Un fichier = un document, envoyé seul** (une requête par fichier, dans l'ordre, comme les photos d'un bien) : un échec ne perd pas les
  autres, et chaque requête reste sous 5 Mo. Le bouton dit la progression (« Envoi 3 sur 10… »). Tout réussi : la fenêtre se ferme, toast
  « N documents ajoutés ». Une partie seulement : avertissement, les fichiers ajoutés quittent la liste et **ceux qui ont échoué restent**
  pour être renvoyés. **La limite de 10 est celle du formulaire** (`CLIENT_DOCUMENT_MAX_FILES`, schéma partagé) : l'API ne reçoit qu'un
  fichier par requête et ne la connaît pas.
- **Clic à côté désactivé** (`disablePointerDismissal`) : un faux clic ne vide pas la saisie ; la croix et Échap ferment, rien ne ferme
  pendant l'envoi (`useModalLock`). Pas d'« Annuler » (convention des formulaires à étapes).
- Entrée des fichiers : `useClientDocumentIntake` (Uppy, comme `usePhotoIntake` qui, lui, ne rend pas les `File`), qui réutilise les
  fonctions pures de `photo-rules` (doublons, capacité, classement des refus).

## Aperçu et suppression

Un clic sur une carte ouvre la fenêtre d'aperçu : titre, nom du fichier, taille, date d'envoi, **description** (absente de la carte,
comme dans la maquette), puis le fichier : une image en entier (un clic l'ouvre dans une visionneuse plein écran), un PDF dans le lecteur
de l'app (zoom, pages à la suite), « Ouvrir dans un onglet », et « Supprimer » (seulement avec `client:update-documents`), qui demande
confirmation dans la même fenêtre ; « Annuler » ramène à l'aperçu. Pour un PDF, la fenêtre est plus large (`sm:max-w-3xl`,
`previewModalOptions`) : une page se lit mal dans 512 px.

### Lecteur PDF (`components/viewer/pdf-viewer.tsx`)

- **Paquet : `react-pdf` 11** (wojtekmaj, MIT, React 19, moteur PDF.js 6.3). Il était **déjà dans `package.json`** (depuis le 17/10/2026,
  commit `b1c10975`, sans aucun usage) et dans le lockfile : rien n'a été installé ni téléchargé. Écartés : `@react-pdf-viewer/core` (plus
  maintenu depuis 03/2023, PDF.js 3), `@pdf-viewer/react` (licence commerciale, PDF.js 4 figé), EmbedPDF (PDFium en WASM, plus lourd,
  récent). `react-pdf` ne rend que les pages : la barre d'outils, le zoom et le responsive sont écrits dans l'app, aux couleurs lux.
- **Worker de PDF.js** : `new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url)`, posé **dans le module qui rend `Document` /
  `Page`** (la doc de react-pdf insiste). Next le sert lui-même (`/_next/static/media/pdf.worker.min.….mjs`) : pas de CDN.
  **`pdfjs-dist` est une dépendance directe**, à la **version exacte** de celle de `react-pdf` (`6.3.289`, sans `^` : deux versions
  donneraient deux copies de PDF.js et un worker qui ne correspond plus à l'API). Avec pnpm, `pdfjs-dist` n'est sinon visible que de
  `react-pdf` : l'import du worker depuis le code de l'app échoue (`Module not found: Can't resolve 'pdfjs-dist/build/pdf.worker.min.mjs'`).
  Quand `react-pdf` monte de version, aligner celle de `pdfjs-dist` (`pnpm why pdfjs-dist` : une seule version).
  - _Piège (10/11/2026)_ : la première version s'appuyait sur `publicHoistPattern: [pdfjs-dist]` dans `pnpm-workspace.yaml` (réglage
    conseillé par la doc de react-pdf, pour pnpm 11). Cela marchait en local et en dev, mais le **build de production** (Nixpacks / Docker) a
    échoué : ce réglage dépend de la version de pnpm qui installe. Une dépendance déclarée marche avec toutes. Un `next build` vérifie ce
    genre de chose ; le dev, lui, tolère le lien hissé de `node_modules`.
- **Chargé à la demande** : `next/dynamic` sans rendu serveur (PDF.js n'existe que dans le navigateur) ; la route des médias lit le fichier,
  session exigée, malgré `Content-Security-Policy: sandbox` (qui ne touche pas un `fetch`).
- **Zoom** (`usePdfZoom`, 50 % à 300 %, pas de 25 %) : le zoom est un facteur de la **largeur de la zone** (100 % = « Ajuster à la
  largeur »). Boutons, `+` / `-` / `0` quand la zone a le focus, Ctrl / ⌘ + molette (le pincement du pavé tactile arrive ainsi), pincement à
  deux doigts (pendant le geste, un `transform: scale` instantané ; le PDF est redessiné net au relâchement). Le point visé reste sous le
  regard (correction du défilement après le rendu).
- **Responsive** : la largeur d'une page vient d'un `ResizeObserver` sur la zone (fenêtre redimensionnée, écran pivoté) ; la zone défile dans
  les deux sens une fois zoomée. **Piège** : la fenêtre est une grille CSS, dont les cellules grandissent avec leur contenu ; sans
  `w-0 min-w-full` sur la zone, zoomer l'élargissait, donc la largeur « à ajuster » mesurée, donc les pages, en boucle (page de 15 000 px
  hors de la fenêtre). Corrigé et testé en navigateur.
- **Mémoire** : un emplacement par page, de taille réservée (le défilement ne saute pas) ; la page ne se dessine que près de l'écran (une
  longueur d'écran avant et après) et se libère en s'éloignant. Le canevas est plafonné à 16 millions de pixels (`toPdfPixelRatio` : à 300 %
  sur un écran Retina, une page A4 pèserait des centaines de Mo).
- **Limites connues** : les polices non embarquées (Helvetica…) sont remplacées par celles du système, et les polices CJK demanderaient les
  `cmaps` de `pdfjs-dist`, non servies (aucune copie dans `public/`) ; les PDF protégés par mot de passe tombent dans l'état d'erreur ;
  PDF.js 6 demande un navigateur récent. Non vérifié dans Firefox ni Safari (Chrome seulement) ni par un `next build`.

### Visionneuse d'image (`components/viewer/document-image.tsx`)

- L'image de l'aperçu est un bouton (« Agrandir l'image … ») qui ouvre `PhotoSlider` de **`react-photo-view`** (déjà celle de la fiche
  publique d'un bien) : zoom à la molette, au double clic et au pincement, déplacement, boutons +/− ajoutés à sa barre, fermeture par la
  croix, un clic sur le fond, Échap ou en tirant l'image vers le bas. Chargée à la première ouverture seulement.
- La visionneuse se pose sur la page, **hors de la fenêtre** : `useModalLock` tient la fenêtre d'aperçu fermée tant qu'elle est ouverte, et
  Échap est pris en phase de capture (la fenêtre garde le focus et le recevrait avant la visionneuse). Fermée, elle rend le focus à l'image.
- Le composant partagé `components/shared/light-gallery/single/` (non utilisé, sans verrou ni focus) n'a pas été repris.

### Autres

- Une carte est un bouton (`aria-label` « Ouvrir le document … »), pas un lien : il n'y a pas de fiche de document.
- **Barre d'onglets de la fiche** (Contrats / Documents) : elle a un cadre `border` + `rounded-lg` et prend toute la largeur disponible
  jusqu'à `lg` (les deux onglets se partagent alors la place), puis se resserre autour d'eux. La maquette les montrait en pastilles sans
  conteneur : le cadre est une demande de l'utilisateur (10/11/2026). Son retrait (`p-[3px]`, 2 px entre les onglets) est celui de
  `PropertiesViewToggle` (liste des biens), et les pastilles ont un rayon concentrique (`--radius` moins 3 px). `TabsList` impose `h-8` par `group-data-horizontal/tabs:h-8` : il
  faut `group-data-horizontal/tabs:h-auto` pour que la barre suive la hauteur des pastilles.

## Droits de la fiche

`getClientDetailAbilities` rend `canUpdateDocuments` (`client:update-documents`) : il commande « Ajouter un fichier » et « Supprimer ». Il
remplace `canUpdate` (`client:update`) sur ce bouton, que la maquette liait à la modification du client.

## Tests

`features/client-documents/tests/` (validateur, schéma multiple, service avec dépôts simulés), `app/api/v1/(clients)/tests/client-documents-routes.test.ts`,
`app/(private)/dashboard/(agence)/clients/[id]/tests/client-documents.test.tsx` (liste, recherche, pagination, ajout multiple, aperçu,
suppression, visionneuse d'image), `pdf-viewer.test.tsx` (lecteur : pages, zoom, bornes, clavier, Ctrl + molette, erreur ; `react-pdf` est
simulé, PDF.js ne tourne pas dans jsdom) et `pdf-zoom.test.ts` (pas, bornes, plafond de pixels). Vérifié en navigateur (Chrome) : ajout de 2
puis de 10 fichiers, refus, onzième fichier, aperçu PDF de 3 pages (rendu, texte sélectionnable, zoom +/−/ajuster, clavier, Ctrl + molette,
défilement, libération des pages) et image (visionneuse, Échap, clic sur le fond, focus), suppression, mobile (390 px, pincement par CDP),
bascule de la barre d'onglets à `lg`, compteur « N documents ».

## Points ouverts

- Les fenêtres d'ajout et d'aperçu sont à **dessiner dans la maquette** (`o4kbD`) ; la maquette montrait aussi un fichier XLSX, que l'app
  refuse (formats demandés : images et PDF).
- Les médias privés se lisent avec n'importe quelle session (`GET /api/v1/media`) : c'est la clé non devinable qui protège un document,
  pas un contrôle de permission sur la route. Un contrôle par ressource serait un chantier à part.
- Deux migrations (`0030`, `0031`) pour une même fonctionnalité : à fusionner avant de pousser si on préfère un historique net (la `0031`
  n'est qu'un `ADD COLUMN`).
