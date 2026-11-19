# Outil d'import de la V1 (Tauri) — maquette de la piste B

Trames dans **Open Design**, projet « Dynasty 8 — Back-office », dossier `outil-import/` (fenêtre réelle : 980 × 760, minimum
720 × 560) : `index.html` (sommaire des pistes), `version-a-parcours.html`, `version-b-deux-colonnes.html`,
`version-c-tableau-journal.html`, **`version-b-complements.html`** (connexion, petite fenêtre, tiroir des refusés) et
**`version-b-final.html`** (journal, « Tout importer », réglages, notifications). Cadre commun : `import.css`, `icons.svg`
(`outil-import/`), `tokens.css` (design system « Dynasty 8 Lux V4 »).

L'outil est dans `dynasty-backup/tools/` (Tauri 2 + React 19 + Tailwind 4, `pnpm tauri dev`). Il reprend les données de la V1
vers le serveur de la V2 par son API (`decisions/reprise-des-biens-v1.md`).

**Statut : piste B retenue et trames validées le 19/11/2026 ; implémentée le même jour** (la B de `version-b-final.html` fait foi ; A et C sont gardées pour mémoire).

## Ce qui est retenu (19/11/2026)

- **Disposition de la B** : colonne de gauche (serveur, sources, étapes avec leur état, import complet, historique, réglages) et
  détail de l'étape choisie à droite, barre d'actions fixe en bas.
- **Journal de type terminal, en temps réel** (idée de la C), en bas de la colonne de droite : une ligne par requête — heure, méthode,
  code HTTP, durée, élément et résultat (« créé », « déjà repris », « refusé »…) —, onglets Tout / Requêtes / Refusés / Signalés,
  « Suivre » (colle au bas), export en fichier texte ; refusés en rouge, signalés en ambre.
- **« Tout importer dans l'ordre »** (idée de la C), seul bouton or de l'écran (les boutons d'étape sont en contour). Il ouvre une
  fenêtre de **plan** (étapes, nombres, durée estimée) avant d'écrire ; pendant l'envoi : Pause et « Arrêter après cet élément »,
  sources et déconnexion verrouillées, une seule importation à la fois.
- **Étapes déjà reprises ignorées par défaut** : clients et employés ne sont **pas idempotents** (les renvoyer crée des doublons) ;
  les biens, les locations et ventes le sont. Le plan lit l'historique pour savoir quoi ignorer.
- **Notifications natives** (macOS) : à la fin de chaque étape (avec le nombre de refus), à la fin de l'import complet, à l'arrêt sur
  une erreur bloquante. Icône : le logo. Page **Réglages** : chaque type s'active ou se désactive, « seulement si la fenêtre est en
  arrière-plan », état de l'autorisation macOS (Autorisées / Refusées), notification de test, lien vers les réglages de macOS. Refusées
  par macOS : l'import marche sans.
- **Logo** : composant `LogoSVG` de l'app (`components/shared/Icons/LogoSVG.tsx`), copié dans l'outil (`src/components/logo-svg.tsx`).
  Disque `#CFBE31` (relevé sur `public/logo.png`), trait en `currentColor`.
- Repris des compléments : badge **LOCAL / PRODUCTION** dès la saisie de l'adresse (production : bandeau et saisie du nom du serveur
  pour confirmer), rappel du droit nécessaire (rôle système) avant la connexion, colonne de gauche réduite à 64 px à 720 px de large,
  tiroir « Détail » avec un motif et une action à faire par refus, « Réessayer les refusés », fermeture retenue tant que les mots de
  passe ne sont pas exportés.

## Fait dans le code (19/11/2026)

Tout se trouve dans `dynasty-backup/tools/` (ignoré par git : le README de l'outil est la référence, cf. « Utiliser » et « Où est quoi »).

- **Disposition B** : colonne de gauche (`sidebar.tsx`, réduite à 64 px sous 800 px), détail de l'étape (`step-panel.tsx`) ou Réglages
  (`settings-panel.tsx`) à droite. Connexion (`login-screen.tsx`) avec badge LOCAL / PRODUCTION dès la saisie, avertissement de production,
  adresses récentes et **email retenu par serveur** (demandé le 19/11/2026 ; préremplit, curseur sur le mot de passe, jamais le mot de passe). L'ancien écran en cartes est supprimé.
- **Moteur** (`hooks/use-import-engine.tsx`) : état de chaque étape, une seule importation à la fois, pause, annulation, enchaînement
  (`lib/import/run-all.ts` : plan, estimations mesurées sur les derniers passages, arrêt sur erreur bloquante selon le réglage).
- **Journal en direct** (`lib/import/journal.ts`, `journal-panel.tsx`) : une ligne par requête, résultat de l'élément sur sa dernière requête,
  onglets, « Suivre », export texte. Rendu limité (lignes mémoïsées, abonnement à 150 ms, formateur d'heure en cache) : sans cela le débit
  tombait de 55 à 9 éléments par seconde sur l'aperçu.
- **Notifications natives** : crate `tauri-plugin-notification` 2, paquet `@tauri-apps/plugin-notification`, permission `notification:default`
  (doc relue par `ctx7`). Texte pur et testé (`lib/notify.ts`), envoi selon les réglages ; état de l'autorisation (autorisées / refusées /
  pas encore demandées) lu sur `window.Notification.permission`, que le plugin injecte.
- **Réglages** (`localStorage`) : trois types de notifications, « arrière-plan seulement », arrêt sur erreur bloquante, ignorer les étapes déjà
  reprises, retenir la fermeture, historique (Finder, effacer). Commandes Rust `open_notification_settings` et `reveal_in_finder` (`system.rs`).
- **Fermeture retenue** (`quit-guard.tsx`, permission `core:window:allow-destroy`) : import en cours, ou mots de passe non exportés.
- **Logo** : `logo-svg.tsx`, jeton `--color-lux-sun`, titre en `lining-nums` ; **icône de l'application** régénérée depuis `public/logo.png`.
- **Aperçu navigateur** (`src/dev/mock-tauri.ts`, `/?mock`) : la couche Tauri simulée, pour vérifier l'interface avec les vraies sources.
- Corrections à reporter dans l'app (`LogoSVG.tsx`) : `fill-sun` n'existe pas dans `app/globals.css` (le disque reste noir) et
  `stroke-linecap` doit s'écrire `strokeLinecap` en JSX.
- 205 tests vitest, `tsc` et `cargo check` verts ; l'import complet a été rejoué de bout en bout sur l'aperçu (vrai dump, vrais biens, serveur simulé).

## Pas encore vérifié / écarts avec la trame

- **Notification native réelle** : application construite (`pnpm tauri build`) essayée le 19/11/2026. Les notifications arrivent bien à macOS sous
  l'identité `fr.dynasty8.import` (autorisation demandée au premier envoi), mais **macOS n'affiche pas de bannière pour l'application active** :
  envoyée depuis la fenêtre au premier plan, elle restait dans le Centre de notifications. Décision du 19/11/2026 : la notification doit
  s'afficher même au premier plan quand « seulement si la fenêtre est en arrière-plan » est décoché ; `present_notifications_in_foreground`
  (`system.rs`) répond « oui » à `shouldPresentNotification:` (vérifié dans le journal `usernoted` : bannière présentée, fenêtre active).
  Reste à confirmer à l'œil, avec le logo. En `tauri dev`, macOS l'attribue au terminal.
- **Fenêtre de fermeture** (`quit-guard.tsx`) : le comportement dépend de `onCloseRequested`, absent du navigateur ; à essayer dans la fenêtre native.
- **Tiroir « Détail des biens »** de `version-b-complements.html` : non fait. Le détail des refus reste la liste « Voir le détail » sous les tuiles
  (refusés, écartés, signalés) ; l'export du journal et son onglet « Refusés » couvrent le reste. « Réessayer les refusés » n'existe pas : relancer
  l'étape suffit pour les étapes idempotentes (biens, locations et ventes).
- **Estimation « ~ 214 contrats sans bien sur le serveur »** : non faite (voir « Hypothèses à confirmer »).
- **Son** : abandonné (pas demandé).

## Hypothèses à confirmer

- Estimation « ~ 214 contrats sans bien sur le serveur » (état 1 des compléments) : demande de comparer avec l'API avant l'envoi ;
  non faisable aujourd'hui sans route dédiée.
- Le débit et la durée estimée se calculent sur les éléments déjà envoyés ; avant le premier passage mesuré, une valeur par élément relevée
  sur la reprise de la V1 (`DEFAULT_MS_PER_ITEM`, `run-all.ts`).
- Les messages de refus affichés dans les trames (catégorie « Entrepôt » introuvable, nom ambigu, photo en PNG) étaient des exemples.
