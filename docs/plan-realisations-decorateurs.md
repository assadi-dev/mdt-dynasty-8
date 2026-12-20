# Plan — Réalisations des décorateurs

**Statut : aperçu validé le 20/12/2026 ; lots A à E faits le 20/12/2026** (migration `0039`, appliquée à la base
locale). Reste le lot F (clôture).

## 1. Ce qu'on livre

Sur `/dashboard/decorators` :

- une colonne **Réalisations** : bouton à icône avec le nombre d'images ;
- une **fiche** façon affiche de film : première réalisation en fond fondu, photo du décorateur, nom, type de
  décoration, puis les images en **mosaïque** ;
- la **gestion des images** (ajout, retrait, ordre) ;
- à la suppression d'un décorateur, **effacement définitif** de ses réalisations du stockage.

### Aperçu validé

Open Design, projet « Dynasty 8 — Back-office », fichier `decorateurs-realisations.html`. La barre noire du haut
change la vue, la largeur d'écran et le thème. Les images sont des substituts (photos des biens de la maquette).

**La fiche suit le thème** : claire en Ivoire et dynasty, sombre en lux. Jetons sémantiques seulement, pas de classe
`dark` sur la fiche (seul le bouton fermer, posé sur l'image, reste un îlot sombre, comme la visionneuse). En clair, le
fondu monte plus haut pour que le texte reste lisible sur une image sombre.

| Capture (`maquette/images/`)                         | Montre                                            |
| ---------------------------------------------------- | ------------------------------------------------- |
| `bo-decorateurs-realisations-v4.png`                 | la fiche, dynasty, bureau                         |
| `bo-decorateurs-realisations-sombre-v4.png`          | la fiche, lux                                     |
| `bo-decorateurs-realisations-tablette-ivoire-v4.png` | la fiche, Ivoire, tablette, image de nuit en fond |
| `bo-decorateurs-realisations-mobile-v4.png`          | la fiche sur mobile                               |
| `bo-decorateurs-realisations-colonne-v4.png`         | la colonne dans le tableau                        |
| `bo-decorateurs-realisations-gestion-v4.png`         | la gestion des images                             |

### Mosaïque

| Largeur                     | Colonnes |
| --------------------------- | -------- |
| ≥ 768 px (bureau, tablette) | 4        |
| 480 à 767 px                | 3        |
| < 480 px                    | 2        |

Hauteurs variées selon un motif répété : pas de trou, pas de saut au chargement. Les images sont **recadrées** dans la
mosaïque ; un clic ouvre l'image entière (`react-photo-view`, déjà installé), avec précédent / suivant.

## 2. Décisions

### Validées avec l'aperçu (20/12/2026)

- La fiche suit le thème (ci-dessus).
- Les images se gèrent dans la fiche, bouton « Gérer les images ».
- **30 images** au plus, **800 Ko** chacune (comme les biens). Une capture de jeu en PNG dépasse souvent 800 Ko : la
  limite tient dans une seule constante, à relever si cela gêne.
- La colonne est la 2ᵉ, juste après « Décorateur ».

### Proposées, appliquées sauf avis contraire

| Question                                             | Retenu                                                                                       |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Photo de profil à la suppression : l'effacer aussi ? | **Non**, inchangé (seules les réalisations étaient demandées)                                |
| Réalisations sur la page publique `/decorators` ?    | **Pas dans ce lot** : images réservées aux comptes connectés                                 |
| Droit d'ajouter et retirer                           | `decorator:update-works` (le Patron l'a d'office par `decorator:*`). Voir : `decorator:read` |

« Nullable » est compris ainsi : **un décorateur peut n'avoir aucune réalisation** (aucune ligne dans la table). Les
colonnes de la table de jointure, elles, sont obligatoires.

## 3. Backend

### Table `decorator_works`

`database/drizzle/schemas/decorator-works.ts`, exportée par `schemas/index.ts`, puis `pnpm db:generate` et
`pnpm db:migrate`.

| Colonne                    | Détail                                          |
| -------------------------- | ----------------------------------------------- |
| `id`                       | UUID                                            |
| `decorator_id`             | FK `decorators`, obligatoire, `cascade`         |
| `media_id`                 | FK `medias`, obligatoire, `cascade`, **unique** |
| `position`                 | rang ; 1 = l'image de fond de la fiche          |
| `created_at`, `updated_at` | **pas de `deletedAt`** : suppression réelle     |

Index `(decorator_id, position)`. La suppression d'un décorateur est douce : le `cascade` ne se déclenche jamais, c'est
le service qui efface.

### Feature

Dans `features/decorators/` (pas de nouvelle feature : même ressource de droits, même journal, et `delete` en a besoin
sans créer de cycle d'imports).

| Méthode                          | Droit                    | Rôle                                                                               |
| -------------------------------- | ------------------------ | ---------------------------------------------------------------------------------- |
| `listWorks(id)`                  | `decorator:read`         | les images dans l'ordre                                                            |
| `replaceWorks(id, { mediaIds })` | `decorator:update-works` | la liste complète voulue : ajouts, retraits, ordre                                 |
| `delete` / `deleteMany`          | `decorator:delete`       | effacent d'abord les réalisations                                                  |
| `collections`                    | inchangé                 | ajoute `worksCount` à chaque décorateur (ce nombre devient public, comme la liste) |

**Contrôles sur chaque image ajoutée** : le média existe, c'est une image, sa taille respecte la limite, sa clé
commence par `photos/decorators/works/`, et aucun autre décorateur ne l'utilise. Le contrôle du dossier est
indispensable : sans lui, on pourrait rattacher le document d'un client, puis le « retirer » pour le détruire.

**Effacement** : le fichier du bucket d'abord, puis la ligne de jointure ; la ligne `medias` est supprimée en douce,
comme partout.

- Stockage injoignable : le décorateur **n'est pas supprimé**, l'action se rejoue.
- Fichier déjà absent : n'empêche rien.
- `deleteMany` : un décorateur dont l'effacement échoue va dans `fail`, les autres sont supprimés.
- Envois au stockage par lots de 100 clés (`DELETE_MANY_MEDIAS_MAX`) : 100 décorateurs × 30 images = 3 000 clés.

**Journal d'audit** : `decorator.updated` avec un champ « Réalisations » (images ajoutées et retirées) ; la
suppression garde la liste des noms de fichiers.

### Routes

| Méthode | Route                          | Corps                                    |
| ------- | ------------------------------ | ---------------------------------------- |
| GET     | `/api/v1/decorator/[id]/works` | —                                        |
| PATCH   | `/api/v1/decorator/[id]/works` | `{ mediaIds: [] }` (ordre = ordre voulu) |

### Envoi des images

Route existante `POST /api/v1/upload/pictures`, avec un dossier de plus dans `core/storage.ts` :
`decoratorWorks: "photos/decorators/works"`.

Les nouvelles images partent **par lots de 5, l'un après l'autre**. Jamais en parallèle : deux envois peuvent recevoir
la même clé (la milliseconde), et le nettoyage du second détruirait le fichier du premier. Ni d'un seul bloc : 30 images
de 800 Ko feraient une requête de 24 Mo.

Rien n'est envoyé avant « Enregistrer » : annuler ne laisse aucun fichier orphelin.

## 4. Front (`app/(private)/dashboard/(entreprise)/decorators/`)

| Fichier                                                                 | Contenu                                                                     |
| ----------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `components/table/decorator-columns.tsx` + `decorator-works-button.tsx` | la colonne et son bouton (nom accessible « Voir les 9 réalisations de … »)  |
| `components/modal/decorator-works-modal.tsx`                            | la fiche, ouverte par `useModalController`                                  |
| `components/card/decorator-works-mosaic.tsx`                            | la mosaïque, ses états (chargement, erreur, vide) et la visionneuse         |
| `components/modal/decorator-works-manage.tsx`                           | la vue « Gérer les images » de la même fenêtre                              |
| `components/form/decorator-works-form.tsx`                              | `PhotoUploader` existant : dépôt, collage, réordonnancement, retrait        |
| `hooks/use-fetch-decorator-works.ts`, `use-decorator-works-form.ts`     | lecture et formulaire                                                       |
| `hooks/use-decorator-mutation.ts`                                       | ajoute `updateWorks` (toasts, invalidation de la liste et des réalisations) |
| `services/decorators.api.ts`, `.queries.ts`, `.abilities.ts`            | appels, clé `works(id)`, `canUpdateWorks`                                   |
| `mocks/decorators.mock.ts`                                              | réalisations fictives                                                       |
| `constants/decorator.ts`                                                | textes                                                                      |

La confirmation de suppression annonce le nombre d'images effacées définitivement.

## 5. Lots (dis-moi par lequel commencer)

| Lot                       | Contenu                                                                                                 | Dépend de |
| ------------------------- | ------------------------------------------------------------------------------------------------------- | --------- |
| **A. Base et métier**     | table, migration, repositories, `listWorks`, `replaceWorks`, droit, journal, tests                      | —         |
| **B. Suppression**        | effacement du bucket par `delete` / `deleteMany`, tests                                                 | A         |
| **C. Routes**             | `GET` / `PATCH …/works`, tests                                                                          | A         |
| **D. Colonne et fiche**   | colonne, fiche, mosaïque, visionneuse, sur données fictives si C n'est pas fait                         | —         |
| **E. Gestion des images** | dépôt, envoi, ordre, confirmation de suppression                                                        | C, D      |
| **F. Clôture**            | `decisions/decorateurs.md`, `maquette/decisions/bo-decorateurs.md`, recette navigateur bureau et mobile | A à E     |

**Ordre conseillé : A → B → C → D → E → F.** Pour voir l'écran au plus tôt : commencer par **D**.

Travail sur une branche `feat/realisations-decorateurs` partie de `dev`, commits séparés par couche.
