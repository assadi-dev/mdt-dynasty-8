# Données de démo et vidéo de présentation

Travaux du 22/12/2026 : une base locale de démonstration (données fictives) et une vidéo commerciale de l'app, catalogue
et back-office, tournée sur cette base. **En pause : à reprendre** (voir « Reprise » en bas).

## 1. Vidage de la base locale (fait à la main, une fois)

Sur `dynasty_immo_db` (Docker local) seulement, jamais sur `DATABASE_URL_PROD` :

- supprimés : biens (et photos, galerie, biens d'exception en cascade), transactions et leur suivi, décorateurs (et
  réalisations), employés **sauf les comptes de rôle système (Admin)** et leurs comptes, lignes du journal d'audit
  écrites par les employés supprimés (la clé étrangère `restrict` l'impose), médias de ces entités ;
- puis fichiers orphelins du bucket MinIO local (882), puis lignes `medias` déjà supprimées en douce (155) ;
- puis `pnpm db:seed` (rôles, types, catégories, zones). Clients, rôles, taxes et types de transaction gardés.

Il n'existe pas de commande pour ce vidage : il s'est fait en SQL, une transaction, avec une garde sur
`current_database()`.

## 2. Seed de démo — `pnpm db:seed-demo`

`database/demo/seed-demo.ts` + `database/demo/data.ts` (branche `feat/seed-demo`, poussée, pas de PR) :

- 7 employés (portraits du trombinoscope de la maquette), compte `prenom.nom@dynasty8.us`, mot de passe
  `Demo-Dynasty8`, rôles Patron / Manageur / Employé / Stagiaire, zone Nord ou Sud ;
- 8 décorateurs (portraits générés de la maquette) avec 3 réalisations chacun ;
- 14 biens en ligne (photos générées de `maquette/images/`), 3 clients et 3 transactions (repère : n° de facture
  `DEMO-001` à `DEMO-003`, au nom du Patron Dominic Weston).
- **Passe par les services**, au nom du premier Admin (`AccountsServicesImpl.runAsUser`) : mêmes validations, droits et
  journal d'audit que l'app. **Idempotent** (chaque élément est retrouvé par son identité). **Refusé hors localhost**
  (`DATABASE_URL` et `S3_ENDPOINT`).
- Photos en PNG d'environ 1 Mo : au-dessus des 800 Ko du formulaire, qui ne s'applique qu'au navigateur.

La vidéo a ajouté en local une location réelle de démo (Ava Sinclair, Duplex Horizon, sans n° de facture), créée par
le formulaire pendant la capture.

## 3. Vidéo de présentation

Projet HyperFrames **hors du dépôt** : `/Users/assadi/Projects/Next/dynasty-8-video` (`BRIEF.md`, `SPEC.md`,
`STORYLINES.md`, `REVIEW.md` = journal des versions). Les scènes sont **générées** par `build/gen.mjs` (relancer après
toute modification, puis `check`, puis `render`). Export final : **`public/videos/presentation.mp4`** (2 min 16 s, 1920 × 1080,
80 Mo, commité sur `feat/video-presentation`).

Choix arrêtés avec l'utilisateur :

- Storyline « vitrine puis coulisses » : catalogue (héros animé avec sa vidéo, biens d'exception, fiche, liste et
  filtres, prise continue du vrai site de la galerie au carrousel des décorateurs, fiche et réalisations d'un
  décorateur), porte « Espace membre », back-office (tableau de bord, biens, **démo complète d'ajout d'une location**,
  équipe, rôles, biens d'exception → vitrine, galerie → accueil), vue mobile, logo.
- Captures du site **local** en thème clair **Ivoire** (`localStorage.theme = "light"`), **jamais « dynasty »** ;
  habillage de la vidéo en sombre (encre, crème, or).
- Back-office filmé avec le compte fictif Dominic Weston ; **aucune donnée réelle à l'écran** : 2ᵉ rangée du
  trombinoscope (Admins réels) effacée de la capture, page Comptes, clients de la V1 et journal d'audit non montrés,
  recherche de client tapée en entier pour ne lister que la cliente fictive.
- Musique : « Joyful Rhythm Walk Funk » (lightbeatsmusic, Pixabay, usage commercial libre), normalisée à −14,3 LUFS,
  **démarre à 5,2 s** (10 temps à 115 BPM) ; scènes calées en temps entiers ; effets de la bibliothèque HyperFrames
  (Pixabay). Les essais ACE-Step (ComfyUI local) sont dans `work/` et `work/proposals/` du projet vidéo.
- Fondus enchaînés de 0,5 s entre toutes les scènes, 0,35 s entre deux états d'un écran.

## Reprise

- Le serveur de dev et l'aperçu Studio sont arrêtés : relancer `pnpm dev` (dépôt), puis dans le projet vidéo
  `npx hyperframes preview` (ou `node ~/.claude/skills/hyperframes/scripts/plugin-cli.mjs preview`).
- Recapturer un écran : les scripts Playwright sont à refaire (ils étaient dans le scratchpad de la session) ; règles :
  Chrome (`channel: "chrome"`), thème `light`, badges de dev masqués, captures ×2, compte Dominic Weston.
- `public/videos/presentation.mp4` est versionné (80 Mo) : le remplacer à chaque nouveau rendu, ou le sortir vers S3 si le dépôt s'alourdit.
- `feat/seed-demo` : ouvrir la PR vers `dev` quand le seed est validé.
