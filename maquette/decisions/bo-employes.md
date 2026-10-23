---
name: project-bo-employes
description: "BO Gestion de l'entreprise › Employés V4: same look as Comptes (list + detail panel) with HR actions (photo, fiche, secteurs, IBAN); frames I06FEl + 4 modals"
metadata:
  node_type: memory
  type: project
  originSessionId: 8254e343-9b55-4f0e-a81a-43aa821332ef
  modified: 2026-10-06T20:49:04.598Z
---

The user decided on 2026-10-06 that the "membres" page is **Employés**, filed under **Gestion de l'entreprise**, not Administration. It must have **the same look as Comptes**, with extra management actions.
The references were 3 screenshots of the old page:
- A green table: Nom Prénom / Grade / Secteurs / IBAN / Téléphone, with a ⋯ menu (Changer la photo, Modifier, Supprimer) and 15 rows per page.
- The edit modal: Nom, Prénom, Secteur (multi tags), Grade, Genre, Téléphone, IBAN.
- The photo modal: a dropzone that also accepts paste.

**The model I chose (not yet validated by the user):**
- An Employé is the HR record (identity, secteurs, IBAN, phone, photo). The Compte is its optional login (0..1).
- **Grade = the role** (since poste = rôle) and is the same value as in Comptes.
- 3 employees are "Sans compte" (Makua, Hunter Selina, Sexton Serena).
- "Ajouter un employé" has a "Créer aussi son compte" toggle, which needs `account:create`.
- Supprimer an employé lets you either archive the account too (default) or only block it.
- RBAC keys: `employee:read|create|update|update-photo|delete`. The catalog total is now 53; Manager has 37/53, Patron 53/53.

**Frames** (x 12520, h 835; sidebar Gestion de l'entreprise expanded: Employés, Comptabilité, Fournitures, Fourrière):
- `I06FEl` (y 39354): list + detail panel.
  - Toolbar: search, Tous/Avec compte/Sans compte filter, grade filter, sector filter, "Ajouter un employé".
  - Rows: photo avatar (from `./images/trombinoscope/*.png`, monogram if there is none), name + compte status, grade chip, secteurs (+n), IBAN mono, phone.
  - Detail panel for Weston Dominic: portrait header with "Changer la photo", Coordonnées (phone and IBAN with copy), Secteurs, Compte de connexion (link "Gérer dans Comptes"), "Modifier la fiche" / "Supprimer l'employé".
- `CcRex` (y 40289): Modifier la fiche. `n7GuEq` (y 41224): Changer la photo. Layout follows the user's inspiration (old cropper): a compact one-line dropzone on top, then a big **crop canvas** (556×340, black background, image letterboxed, area outside the 3:4 portrait crop box dimmed, rule-of-thirds lines, white corner handles, a vertical tool column on the left: annuler / pivoter / zoom + / zoom − / recentrer, a "Portrait 3:4" chip), then a hint line + "Retirer la photo". Modal 600 wide. `sbpwZ` (y 42159): Ajouter un employé (with the account block). `QasoQ` (y 43094): Supprimer (account option).

Names used the Nom Prénom order, as in the old page. **Superseded on 2026-10-22: a person's name is always displayed Prénom Nom** (and the monogram follows, first name then last name), see `convention-code.md` rule 20. The Employés frames (`I06FEl`, the detail panel and the modals) still show Nom Prénom: to redraw in Pencil.

Related: [[project-bo-comptes]], [[project-bo-rbac]], [[project-bo-trombinoscope]].

## Trame relevée le 21/10/2026 (avant d'implémenter `/employes`)

Relevée avec le MCP `pencil` sur `I06FEl` et les 4 modales (overlays `tZBT8` Modifier, `s518m2` Ajouter,
`a3zdgt` Photo, `Z8pae` Supprimer). Frame 1440×835 ; contenu 1128 de large = liste 744 + écart 24 +
panneau de détail 360.

**Barre d'outils** (h 38) : recherche 290 « Nom, téléphone, IBAN… » · filtre segmenté 288 `Tous 9` /
`Avec compte 6` / `Sans compte 3` (compteurs en gras or / gris) · filtre grade 163 « Tous les grades » ·
filtre secteur 173 « Tous les secteurs » · bouton or « Ajouter un employé » 174 (le seul bouton or plein).

**Liste = tableau** (pas de cartes : colonnes). En-tête h 37, lignes h 54, pied h 34. Colonnes : case 15 ·
EMPLOYÉ 215 (avatar 36 photo ou monogramme, « Prénom Nom » 13/600 (ordre du 22/10/2026), « Compte actif » avec coche verte ou
« Sans compte » italique pointillé) · GRADE 118 (pastille ; dorée avec couronne pour « Patron ») ·
SECTEURS 112 (première pastille + « +n ») · IBAN 78 (JetBrains Mono, majuscules) · TÉLÉPHONE 74 · menu ⋯ 28.
Aucun tri visible dans les en-têtes. Ligne sélectionnée : bordure et fond or, nom en `lux-gold-soft`.
Pied : à gauche « 9 employés · 3 sans compte », à droite « 15 par page · Page 1 sur 1 ».

**Panneau de détail** (360, ouvert par clic sur une ligne, croix pour fermer) : portrait 200 de haut avec
scrim, bouton « Changer la photo » en haut à gauche, nom 19/700 blanc, pastilles grade + genre ;
COORDONNÉES (téléphone, IBAN, un bouton copier chacun) ; SECTEURS (pastilles avec épingle) ;
COMPTE DE CONNEXION (lien « Gérer dans Comptes », login, pastille d'état « Actif », rappel « le grade est
le rôle du compte ») ; « Modifier la fiche » (contour or) et « Supprimer l'employé » (rouge discret).

**Modales** (largeurs ≈) : *Modifier la fiche* 560 — Nom*, Prénom*, Grade (liste « Nom · Rang 04 », rangs
inférieurs seulement), Genre (3 choix), Secteurs (multi-pastilles + « Ajouter un secteur… »), N° Téléphone,
IBAN, encadré d'information sur le grade. *Ajouter un employé* 600 — mêmes champs (Grade*) + bloc « Créer aussi
son compte de connexion » (interrupteur ; Identifiant `prenom.nom` + suffixe `@dynasty8.us` ; Mot de passe
généré, monospace, bouton copier). *Changer la photo* 600 — zone « Glissez ou collez (⌘V) » + Parcourir,
canevas de recadrage noir 3:4 (outils : annuler, pivoter, zoom +/−, recentrer), « Retirer la photo ».
*Supprimer* 520 — résumé de l'employé, puis, s'il a un compte, choix « Archiver aussi le compte »
(défaut) / « Bloquer le compte seulement », rappel que ventes, locations et clients sont conservés.
Chaque pied de modale affiche la clé de permission en monospace (`employee:update`, `employee:create`,
`employee:update-photo`, `employee:delete`) : annotation de conception.

**À ne pas reproduire** : le niveau « Catalogue » du fil d'Ariane (copie de la frame Biens ; le fil du code
vient de `NAV_SECTIONS` : « Gestion de l'entreprise › Employés ») ; les noms de nœuds « Actifs » / « Bloqués »
du filtre (les libellés sont « Avec compte » / « Sans compte ») ; le login `dominicweston@…` du panneau
(la convention est `prenom.nom@dynasty8.us`, comme dans la modale d'ajout).

## Décisions du 21/10/2026 (implémentation du tableau)

- **Colonne SECTEURS retirée** : les secteurs ne sont pas exploités dans cette version. Le tableau du
  code a pour colonnes : case · EMPLOYÉ · GRADE · IBAN · TÉLÉPHONE · AJOUTÉ LE (· MODIFIÉ LE, masquée par
  défaut, via le menu « Colonnes ») · menu ⋯. Le filtre « Tous les secteurs » de la barre d'outils, la
  section SECTEURS du panneau de détail et le champ Secteurs des modales *Modifier* / *Ajouter* tombent
  avec elle.
- **Filtre grade** : à choix multiple (« Tous les grades », « Patron +1 » et un compteur doré), placé en
  fin de barre d'outils, juste à gauche du bouton « Colonnes » (et non à côté de la recherche comme dans
  `I06FEl`).
- **Filtre « Statut »** à la place du filtre segmenté « Tous / Avec compte / Sans compte » (un employé a
  toujours un compte) : un menu (`MenuSelect`) « Tous » / « Actifs » / « Suspendus », juste avant le
  filtre grade. La ligne affiche « Compte suspendu » (rouge doux, icône pause) au lieu de « Compte
  actif ». À reporter dans Pencil avec le retrait des secteurs.
- **Modale « Ajouter un employé »** (capture du 21/10/2026, overlay `s518m2`) : description « La fiche
  apparaît sur le trombinoscope dès sa création. » ; Nom* / Prénom* ; Grade* seul ; **Genre seul sur sa
  rangée, deux choix Homme / Femme** (pas « Autre ») ; **pas de champ Secteurs** ; N° Téléphone / IBAN ;
  bloc « Compte de connexion » **sans interrupteur** (compte toujours créé), Identifiant + suffixe
  `@dynasty8.us`, Mot de passe généré (mono, régénérer, copier). La clé `employee:create` du pied
  reste une annotation de conception. **Ajusté ensuite (même jour)** : deux étapes (pastilles
  numérotées sans libellé) — la fiche, puis le compte de connexion sans en-tête, un champ par rangée
  sur toute la largeur ; pas de bouton « Annuler » (« Suivant », puis « Retour » / « Ajouter
  l'employé ») ; fenêtre de 600 px.
- **Barre d'outils** : recherche à gauche ; à droite Statut, Grade, « Colonnes », puis « Ajouter un
  employé » tout à droite.
- **Tri par défaut** : `createdAt` décroissant (les derniers ajoutés d'abord) ; les en-têtes triables
  portent une flèche (EMPLOYÉ par nom, AJOUTÉ LE, MODIFIÉ LE).
- **À reporter dans Pencil** (pas fait : MCP déconnecté le 21/10/2026, socket absent) : retirer la colonne
  SECTEURS de `I06FEl` (en-tête et cellules), le filtre secteur de la barre d'outils, la section SECTEURS
  du panneau et le champ Secteurs des overlays `tZBT8` (Modifier) et `s518m2` (Ajouter).

## Décisions du 22/10/2026 (panneau de détail, `RbeMX`)

- **Ouverture** : au clic sur l'avatar et le nom de la ligne (et non sur toute la ligne, comme
  l'indiquait la première lecture de la maquette). Croix, Échap pour fermer.
- **Entrée et sortie animées** (Motion) : le panneau change de largeur (360 + 24 de marge), le tableau
  s'ajuste en même temps.
- **Désactivé en vue mobile** (sous `sm`, 40 rem) : pas de place à côté du tableau, et empilé au-dessus
  il n'est pas agréable. La maquette mobile n'a donc pas de panneau ; les lignes n'ouvrent rien.
- **Pas reproduits** : « Changer la photo » (pas encore branché), « Gérer dans Comptes » (page à venir),
  section SECTEURS. Le monogramme tient lieu de photo dans le portrait.
- **À reporter dans Pencil** (MCP non modifié) : retirer ces trois éléments de `RbeMX`, passer le nom en
  « Prénom Nom », le login en `prenom.nom@dynasty8.us`, et ajouter l'état « Suspendu » de la pastille.

## Décisions du 22/10/2026 (modale « Modifier la fiche », overlay `tZBT8`)

- **Un seul formulaire**, sans étapes, 560 px. Mise en forme **identique à l'ajout** pour le Grade
  (seul sur sa rangée) et le Genre (seul sur sa rangée, deux choix Homme / Femme, pas de 3e choix).
  Pas de champ Secteurs. Un seul bouton « Enregistrer » (pas d'« Annuler »).
- Champs préremplis : Nom*, Prénom*, Grade, Genre, N° Téléphone*, IBAN ; en dessous, l'encadré
  d'information sur le grade (« le grade est le rôle du compte »).
- **À reporter dans Pencil** (MCP déconnecté, socket absent) : retirer le champ Secteurs de `tZBT8`,
  passer le Genre à deux choix, retirer « Annuler ». Le code a servi de référence pour la modale.
- **Ordre du nom (règle du 22/10/2026)** : « Prénom Nom » partout à l'affichage (colonne EMPLOYÉ,
  libellés d'accessibilité, en-tête de la modale Modifier : « Rebecca Thompson », monogramme « RT »).
  La trame relevée plus haut (« Nom Prénom 13/600 ») est à redessiner dans Pencil.
- **Suppression (22/10/2026, overlay `Z8pae`)** : une confirmation unique pour un ou plusieurs
  employés (liste des noms « Prénom Nom », « + N autres »), sans le choix « Archiver aussi le compte /
  Bloquer le compte seulement » : le compte est toujours supprimé avec la fiche, bloquer = « Suspendre ».
  À reporter dans Pencil (MCP déconnecté) ; le code suit la fenêtre de confirmation des Clients.
- **Suspendre (22/10/2026, pas de trame dans Pencil)** : une fenêtre unique pour un ou plusieurs
  employés (560 px, comme « Modifier la fiche », icône pause à gauche du titre, sous-titre = les noms
  « Prénom Nom »). En tête, l'interrupteur **« Durée indéterminée »** (carte avec son explication) ; dessous deux champs
  date côte à côte (l'un sous l'autre en mobile), **Début** (aujourd'hui par défaut, jamais le futur) et
  **Fin** (jour compris). Interrupteur actif : la fin est grisée (« Jusqu'à la levée »), pas masquée.
  Puis **Motif** (zone de texte) et l'encadré d'information « le
  compte est bloqué dès la validation et ses sessions sont fermées », un seul bouton « Suspendre ».
  Remplace les durées 24 h / 7 j / 30 j / indéfinie / date de la fenêtre Bloquer des Comptes (`cz9ss`)
  pour les employés. À reporter dans Pencil (le code a servi de référence).
