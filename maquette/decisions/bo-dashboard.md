# BO — Tableau de bord (`/dashboard`)

Maquette : `pencil-new.pen`, frame **`gdau6`** « BO Dashboard V4 - Opérationnel » (desktop 1440).
Version mobile : `GqPje` (390), pas encore implémentée.

Code : `app/(private)/dashboard/` — branché sur l'**API réelle** (`GET /api/v1/dashboard/kpis`, `features/dashboard`,
cf. `decisions/kpis-du-dashboard.md`) ; `NEXT_PUBLIC_USE_DASHBOARD_MOCK=true` rend les données simulées
(`mocks/dashboard.mock.ts`). Implémentation par rangées.

## Rangée 1 (`lKcJ1`) — faite

Trois colonnes 300 / 416 / 380 (gap 16), reprises en `fr` sur `xl` ; sur `lg`, deux colonnes et le CA
passe dessous ; une colonne sur mobile.

| Bloc | Frame | Contenu |
|---|---|---|
| Revenu Total (vedette) | `VZBN6` | fond or plein `lux-gold`, médaillon ink + `dollar-sign`, montant 32 px, pastille d'évolution (`trending-up`) et « +16 191$ depuis le 14/09/2026 » |
| Mini KPIs | `gKtAZ` | 2 × 2 tuiles `surface-1` : Locations (`key`, « ce mois »), Ventes (`building`, « ce mois »), Total Clients (`users`, évolution en or), Semaine N (`calendar-days`, heure, « Sam 19 sept 2026 ») |
| Taux appliqué (maquette : « Chiffre d'affaires en $ ») | `O9gKu` | titre + onglets Locations / Ventes (à la place du choix du mois de la maquette), une barre par type de transaction (la maquette en montre deux : Location LS, Location Blaine County), note en bas |

Choix faits en codant :

- Montants au format de la maquette (« 1 125 257$ », dollar après) ; pourcentages au format français
  (« +1,44 % » au lieu de « +1.44% »).
- La tuile « Semaine » est l'horloge du lecteur (numéro de semaine ISO, heure à la minute), pas une donnée
  serveur ; vide pendant l'hydratation.
- **Titre « Taux appliqué »** (11/11/2026, d'abord « Chiffre d'affaires en % », puis « Taux par type de transaction ») : la carte montre la **part** de chaque type (des
  pourcentages), pas des montants ; la maquette (`O9gKu`) l'appelle encore « Chiffre d'affaires en $ » et reste à corriger.
- Carte du CA : **sans choix du mois** (retiré le 01/11/2026) ; le CA couvre **tous les contrats** (la page n'envoie aucune période, le 01/11/2026), non plus le seul mois en cours. Deux **onglets
  Locations / Ventes** (`commercialMode` `rental` / `sale`, Locations par défaut, état local de la carte) filtrent
  les types ; les deux modes arrivent dans la même requête, changer d'onglet n'en relance pas.
- Barres du CA : **une par type de transaction du mode choisi**, en bouclant sur tous ses types (ceux qui n'ont rien
  rapporté compris, à 0 %), dans leur ordre d'affichage. Largeur = part du type **dans le CA de ce mode** (la
  maquette étire la plus grande à 100 %). Le type en tête est en or, les autres en crème /30. Un mode sans CA affiche « Aucun chiffre d'affaires pour le moment. ». Note « Part de chaque type de transaction dans le chiffre d'affaires ».

## Rangées 2 et 3 (`tza2i`, `UPmot`) — faites (01/11/2026)

Deux colonnes dès `lg` (600 / 512 sur `xl` pour la rangée 2, 680 / 432 pour la rangée 3, en `fr` ; la maquette dessinait 692 / 420 pour la rangée 2, rééquilibrée le 01/11/2026 : la vidéo d'attente, qui garde son ratio, faisait une carte « Annonces » trop haute), une colonne sur mobile.
Mêmes primitives que la rangée 1 : fond `lux-surface-1`, bordure crème /12, coins 12, marge 20 (`$bo-card` = `surface-1`,
`$bo-bg-warm` = `lux-ink`, `$bo-accent-soft` = or /16). Coque, titre et erreur des cartes : `components/card/dashboard-card.tsx`.
Entrée : fondu et montée de 24 px, décalés (`riseIn`), après la rangée 1.

| Carte | Frame | Ce qui est codé |
|---|---|---|
| Annonces | `Z2EHbD` | **La page des annonces n'existe pas** (ni table, ni droits) : la carte garde son en-tête (médaillon `megaphone`, titre, pastille or « BIENTÔT DISPONIBLE ») et montre à la place de la liste la **vidéo d'attente** `public/videos/waiting.mp4` (1920×1080, 5 s). Muette, en boucle, sans commandes, décorative (`aria-hidden`) ; sous `prefers-reduced-motion`, elle reste sur sa première image. Son cadre garde le **ratio 16:9 de la vidéo** (`aspect-video`) : elle s'affiche en entier, sans rognage, et la carte est aussi haute que sa largeur le demande (406 px à 600 px de large, contre 325 dans la maquette ; deux colonnes de 372 px sur `lg` : 327 px). Le graphique voisin remplit la hauteur gagnée (ses barres suivent). La liste de la maquette (une ligne par annonce, pastille « N nouvelles », « Voir toutes les annonces ») revient avec la vraie page ; une première version simulée (`mocks/announcements.mock.ts`) a été retirée au profit de la vidéo |
| Total des Ventes et Locations | `WEgDe` | titre, deux compteurs (`Locations`, `Ventes`) puis sept barres du lundi au dimanche, le jour le plus actif en or plein, les autres en or /30. **Sans choix du mois** (retiré le 01/11/2026) : sous-titre « Par jour de la semaine ». Barres tracées à la main (div, hauteur en %), sans bibliothèque de graphique ; un jour à 0 reste un trait de 2 px |
| Top contributions | `Z0TUx` | avatar (initiales, le premier en or plein), « Prénom Nom », « 15 locations · 0 vente », barre de la part du premier, total en dollars. Sous-titre « Classement par total $ » (sans mois). Le menu « … » n'est **pas posé** : aucune action n'est définie |
| Dernières Locations et Ventes | `mtQYe` | une ligne par opération : icône (`key` pour une location, `building` pour une vente), bien, « Location LS · Appartement », total, date « 19-09-2026 à 01:42 » (heure du lecteur) |

Choix faits en codant :

- **Les compteurs du graphique sont des boutons à bascule** : « Locations » (ou « Ventes ») ne garde dans le graphique que ce
  mode (`aria-pressed`, fond or /16 et libellé or clair quand il est actif, survol en crème /8). **« Locations » est choisi à
  l'ouverture** (comme l'onglet par défaut du CA par type) ; un second clic sur le mode actif revient aux deux, un clic sur
  l'autre change de mode. Les nombres des compteurs restent les totaux. Le sous-titre ajoute le mode (« Par jour de la
  semaine · Locations »). L'état est local à la carte (pas dans l'URL).
- **Infobulle d'une barre** (composant `Tooltip` du projet, au survol et au focus) : le nom du jour, puis ce que le graphique compte et
  ce que cela a rapporté : `Locations : 3` et `Revenu : 627$` à l'ouverture. Le revenu est la somme de ce que les contrats **commencés
  ce jour-là** ont rapporté jusqu'à maintenant : les loyers cumulés des locations (`total × jours dus`) et le prix des ventes. Sans choix
  (les deux modes) : `Locations`, `Ventes` puis `Revenu`, somme des deux ; avec « Ventes » : `Ventes : 1`, `Revenu : 5 000$`. Chaque jour est aussi lu en entier par les
  lecteurs d'écran (`aria-label`).
- **Dix lignes, cinq visibles** : le classement et les dernières opérations reçoivent 10 éléments (`TOP_CONTRIBUTORS_LIMIT`,
  `LATEST_TRANSACTIONS_LIMIT`) dans une zone de **hauteur fixe qui défile** et montre cinq lignes (332 px). Les lignes du classement
  font 52 px, 18 px entre elles (la maquette : 32 et 14, six lignes sans défilement) pour que sa zone ait la hauteur de l'autre
  carte, qui partage sa rangée : sans cela, la carte du classement aurait 117 px de vide. La zone prend le focus clavier dès
  qu'elle défile.
- **Hauteurs de la maquette** : titres et lignes aux interlignes de la maquette. La rangée 2 fait 406 px sur `xl` (325 dans la
  maquette) parce que la vidéo d'attente garde son ratio ; la rangée 3 fait 429 px (356, la maquette avait six et trois lignes).
- **Droits** : sans `dashboard:read-team-stats`, le classement et les dernières opérations ne portent que sur les ventes de
  l'employé (`kpis-du-dashboard.md`).

## Chiffre d'affaires par secteur et nouvel ordre des cartes — fait, données simulées (11/11/2026)

**Pas dans la maquette** : la carte reprend le gabarit de « Taux appliqué » (`O9gKu`) et la coque `DashboardCard` ;
à dessiner dans la maquette (et à replacer dans la grille) si l'on veut qu'elle fasse foi. Code :
`components/card/revenue-by-zone-card.tsx`, `hooks/use-revenue-by-zone.ts`, `use-fetch-revenue-by-zone.ts`.

- **Contenu** : titre « Chiffre d'affaires par secteur » (« secteur » est le mot de l'interface, la donnée est la zone,
  `decisions/zones.md`), un filtre à droite du titre, une barre par secteur (nom, **total en dollars** puis part en %), note
  « Part de chaque secteur dans le chiffre d'affaires ». Le secteur qui rapporte le plus (parmi ceux affichés) est en or, les autres en
  crème /30 ; un secteur à 0 reste dans la liste (0 $, 0 %, barre vide) ; sans aucun chiffre : « Aucun chiffre d'affaires pour le moment. ».
  Pas d'onglets Locations / Ventes : le total d'un secteur compte les deux modes.
- **Filtre** : `DataTableMultiSelectFilter` (le composant des filtres de tableau, avec `MapPinIcon` comme le filtre « Zone » des employés),
  ramené à 30 px de haut pour s'aligner sur les onglets de la carte voisine. Il **liste tous les secteurs**, se coche à plusieurs (recherche,
  « Effacer », compteur) et **aucun choix = tous les secteurs** (bouton « Tous les secteurs »). Désactivé tant que les secteurs chargent.
  L'état est local à la carte (pas dans l'URL), comme l'onglet de la carte voisine.
- **Part** : calculée sur le CA de **tous** les secteurs, pas sur celui des secteurs cochés (`toZoneRevenue`, `dashboard.utils.ts`) : les barres
  gardent leur longueur quand on coche ou décoche (un secteur seul serait sinon toujours à 100 %). Un choix qui ne contient que des secteurs
  disparus vaut « tous ».
- **Place et ordre des rangées** (demandes du 11/11/2026, **écart à la maquette**) : la carte a d'abord pris la place du classement, puis celle de
  « Total des Ventes et Locations » ; chaque carte déplacée a pris la place de la suivante. Ordre actuel : rangée 2 = **Annonces | CA par secteur**
  (600 / 512 sur `xl`) ; rangée 3 = **Total des Ventes et Locations | Dernières Locations et Ventes** (680 / 432) ; rangée 4 = **Top contributions**,
  seul, sur toute la largeur (la maquette : activité à droite des annonces, classement à gauche des dernières opérations). Les entrées (`riseIn`)
  suivent l'ordre de lecture : annonces 0, CA par secteur 1, activité 2, dernières opérations 3, classement 4. La carte du CA par secteur s'étire à la
  hauteur de la vidéo des annonces : sa note reste en bas (`mt-auto`). Le classement garde ses mesures (cinq lignes de 52 px) : seul en rangée, il
  ne règle plus sa hauteur sur celle des dernières opérations. Sur mobile le filtre passe sous le titre.
- **Données** : la carte lit `GET /api/v1/dashboard/revenue-by-zone` (`fetchRevenueByZoneApi`), avec la période de la page et **sans `zoneIds`**
  (elle filtre dans la page, pour que son filtre liste toujours tous les secteurs). Le secteur d'un contrat est celui de sa marge ; revenu calculé
  comme le revenu total : `decisions/kpis-du-dashboard.md`. `NEXT_PUBLIC_USE_DASHBOARD_MOCK=true` (et les tests) lit `DashboardMock.revenueByZone`
  (quatre secteurs fictifs dont un à 0). Une zone sans marge ni contrat reste à 0.
- **Reste à décider** : les contrats dont la marge n'a pas de secteur ne sont dans aucune barre (une ligne « Sans secteur » ? exclus, comme aujourd'hui ?).

## Sélecteur de période — fait (01/11/2026)

Pas de trame dans la maquette de bureau (la maquette mobile `GqPje` n'a que la pastille « Septembre », un choix de mois) : le
contrôle reprend le gabarit du bouton « Filtres » des listes. Code : `components/shared/PeriodPicker/period-picker.tsx` (promu le 22/11/2026, partagé avec « Mes activités »), logique pure dans `lib/period.ts`.

- **Par défaut : « Cette semaine »** (décidé le 11/11/2026 ; c'étaient les « 7 derniers jours » depuis le 01/11/2026) : sans rien dans
  l'URL, la page affiche la semaine en cours, du lundi à aujourd'hui compris. « Toute la période » est un choix explicite
  (`?period=all`) ; l'**API** garde sa règle : sans `from` ni `to`, elle renvoie tout. Choisir « Cette semaine » (ou toute plage qui
  lui est égale) n'écrit rien dans l'URL (la valeur par défaut, qui suit le jour qui passe) ; « 7 derniers jours » s'écrit désormais
  `from` / `to` comme les autres. Le lundi la semaine ne compte qu'un jour : elle se confond avec « Aujourd'hui », et le défaut l'emporte.
- **Bouton**, en haut à droite de la page, qui dit la période : « Toute la période » (`period=all`), le nom d'une période
  prédéfinie (« Ce mois-ci ») ou les deux dates (« 14/09/2026 – 30/09/2026 », « Depuis le … », « Jusqu'au … »). Quand une
  période s'applique, fond et texte or léger, comme « Filtres » avec des filtres actifs.
- **Panneau** (popover, thème lux) : à gauche les **périodes prédéfinies** (Toute la période, Aujourd'hui, 7 derniers jours, 30
  derniers jours, Cette semaine, Ce mois-ci, Le mois dernier, Cette année), qui **s'appliquent d'un clic** et ferment le panneau ;
  à droite un **calendrier de plage** (deux mois côte à côte dès 48 rem, un seul en dessous ; jours futurs désactivés, car un
  contrat ne commence pas dans le futur), un récapitulatif de la plage choisie, la mention « Contrats commencés pendant la
  période » et « Appliquer » (désactivé tant qu'aucun jour n'est choisi ; un seul jour cliqué vaut ce jour-là).
- **Période prédéfinie** : la semaine commence le lundi ; la fin d'une période en cours est « aujourd'hui » ; « Le mois dernier »
  va du 1er au dernier jour du mois précédent. L'URL garde les jours (`from`, `to`), jamais le nom de la période : le libellé la
  reconnaît tant qu'elle correspond à aujourd'hui, sinon le bouton écrit les deux dates. Quand plusieurs périodes se
  confondent (le lundi, « Cette semaine » et « Aujourd'hui » ; le 1er du mois, « Ce mois-ci » et « Aujourd'hui »), la période par
  défaut l'emporte, puis la première de la liste : le lundi, le bouton et la liste disent « Cette semaine ».
- **État dans l'URL** (nuqs) : `/dashboard?from=2026-10-01&to=2026-10-31`, au format de l'API, ou `?period=all` ; sans paramètre, la
  semaine en cours ; une URL modifiée à la main (jour inexistant, début après la fin) est ignorée et retombe sur ce défaut. Avec
  `period=all`, la page n'envoie ni `from` ni `to` : tous les contrats comptent. Le bouton nomme la période par défaut dès le rendu
  serveur (sans horloge) ; les autres périodes prédéfinies se reconnaissent une fois le navigateur chargé.
- **Toutes les cartes** suivent la période (voir `decisions/kpis-du-dashboard.md`) ; la carte « Annonces » (vidéo) et la tuile
  « Semaine » (horloge du lecteur) n'en dépendent pas.
- La plage du calendrier prend l'or léger de la page (la couleur `muted` du thème lux est celle de la fenêtre : la plage y
  serait invisible).

## À faire (01/11/2026)

1. ~~**Rangées 2 et 3**~~ : faites (voir plus haut).
2. ~~**Sélecteur de période**~~ : fait (voir plus haut). Reste, pour la version mobile, la pastille de période globale de la
   maquette `GqPje` (le même contrôle, plus compact).
3. **Cron** qui fait avancer `elapsedDays` et `accumulatedTotal` (`statistiques-revenus.md`, « Points ouverts ») : le dashboard
   ne lit pas ces colonnes, donc rien n'en dépend ; le mécanisme (route + secret, tâche Node, `pg_cron`) est à choisir.
4. **Version mobile** (`GqPje`, 390 px) : barre d'onglets à la place de la sidebar, pastille de période globale, bandeau
   d'annonces, top 3.
5. **Annonces réelles** : table, droits, page de gestion, puis la liste de la maquette et le lien « Voir toutes les annonces » à
   la place de la vidéo d'attente (`announcements-card.tsx`).
6. **Graphique** : le projet a `recharts` (3.8) et `components/ui/chart.tsx` (shadcn), inutilisés ; la carte « Total des Ventes et
   Locations » est faite à la main. À migrer si l'on veut des axes, des échelles ou d'autres graphiques.
7. ~~**CA par secteur réel**~~ : fait (11/11/2026, route `revenue-by-zone`). Reste le sort des contrats dont la marge n'a pas de secteur (voir plus haut).
