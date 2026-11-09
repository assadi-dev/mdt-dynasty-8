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

| Route | Rôle |
|---|---|
| `GET …/documents?page&pageSize&search&orderBy&orderDirection` | la page de documents (`Paginated<ClientDocument>`) ; client inconnu : page vide |
| `POST …/document` (`multipart/form-data` : `file`, `title?`, `description?`) | ajoute **un** fichier, `201` ; `400` format / taille / fichier manquant, `404` client inconnu |
| `DELETE …/document/[documentId]` | `204` ; `404` |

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
comme dans la maquette), puis le fichier : une image en entier, un PDF dans le lecteur du navigateur (`<iframe>` sur
`GET /api/v1/media`), « Ouvrir dans un onglet », et « Supprimer » (seulement avec `client:update-documents`), qui demande confirmation
dans la même fenêtre ; « Annuler » ramène à l'aperçu.

- **Aperçu PDF sans paquet npm** : l'`<iframe>` suffit dans Chrome (vérifié le 10/11/2026), malgré l'en-tête
  `Content-Security-Policy: sandbox` que la route des médias pose sur tout fichier. Non vérifié dans Firefox ni Safari ; « Ouvrir dans un
  onglet » reste le repli. Un rendu identique partout demanderait un paquet (`pdfjs-dist` / `react-pdf`) : **rien n'a été installé**, c'est
  une décision à prendre avec l'utilisateur.
- Une carte est un bouton (`aria-label` « Ouvrir le document … »), pas un lien : il n'y a pas de fiche de document.

## Droits de la fiche

`getClientDetailAbilities` rend `canUpdateDocuments` (`client:update-documents`) : il commande « Ajouter un fichier » et « Supprimer ». Il
remplace `canUpdate` (`client:update`) sur ce bouton, que la maquette liait à la modification du client.

## Tests

`features/client-documents/tests/` (validateur, schéma multiple, service avec dépôts simulés), `app/api/v1/(clients)/tests/client-documents-routes.test.ts`,
`app/(private)/dashboard/(agence)/clients/[id]/tests/client-documents.test.tsx` (liste, recherche, pagination, ajout multiple, aperçu,
suppression). Vérifié en navigateur (Chrome) : ajout de 2 puis de 10 fichiers, refus, onzième fichier, aperçu PDF et image, suppression,
mobile (390 px), compteur « N documents ».

## Points ouverts

- Les fenêtres d'ajout et d'aperçu sont à **dessiner dans la maquette** (`o4kbD`) ; la maquette montrait aussi un fichier XLSX, que l'app
  refuse (formats demandés : images et PDF).
- Les médias privés se lisent avec n'importe quelle session (`GET /api/v1/media`) : c'est la clé non devinable qui protège un document,
  pas un contrôle de permission sur la route. Un contrôle par ressource serait un chantier à part.
- Deux migrations (`0030`, `0031`) pour une même fonctionnalité : à fusionner avant de pousser si on préfère un historique net (la `0031`
  n'est qu'un `ADD COLUMN`).
