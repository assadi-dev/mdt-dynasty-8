# BO Liens utiles V4

Dessinée le 23/10/2026 dans `maquette/pencil-new.pen`, sous les frames Employés. Pas d'écran
équivalent en V1 : la trame vient de la description de l'utilisateur. **Liste et modale validées le
23/10/2026** ; navigateur intégré dessiné le même jour, en attente de validation.

| Frame | ID | Position |
|---|---|---|
| BO Liens utiles V4 (vue direction) | `Nw1WO` | x 12520, y 44049 |
| Modale Ajouter un lien (direction, switch Public) | `h0nPC` | x 14080, y 44049 |
| Modale Ajouter un lien (employé, sans switch ; cartes Agence sans ⋮) | `c1nI03` | x 15640, y 44049 |
| Navigateur intégré | `s13Zrq` | x 12520, y 45060 |
| Navigateur intégré, site qui refuse l'affichage | `b9TDQr` | x 14080, y 45060 |
| Navigateur intégré, adresse `http://` bloquée | `CjTnL` | x 15640, y 45060 |
| Sélection active (vue sans `link:publish` : liens personnels cochables) | `Op97C` | x 17200, y 44049 |
| Note « Spec Liens utiles V4 » | `r8DB9s` | x 11880, y 44049 |

## Page

- Shell copié du Trombinoscope (`RD7HS`). Sidebar : **« Liens utiles » juste après « Tableau de bord »**,
  icône `bookmark`, item actif. Fil d'Ariane « Tableau de bord › Liens utiles », sous-titre « Vos liens et
  ceux partagés par la direction ».
- Barre d'outils : recherche « Rechercher un lien (titre, description)... » à gauche ; à droite, la pastille
  « 9 liens » et le bouton or plein **« Ajouter un lien »** (le seul de la page).
- **Une liste unique, sans onglets** : grille de cartes, 3 par ligne, gap 16. Les liens publics de la direction
  passent **toujours en premier**, puis les liens personnels. Les « liens par défaut » sont ces liens publics :
  il n'y a pas d'autre sorte de lien.
- Pas de pagination dessinée (le pied de liste du projet, « Éléments par page », n'apparaît qu'au-delà d'une
  page).
- **Filtre de type** (ajouté le 23/10/2026, dans `Nw1WO` et `Op97C`) : menu « Tous » (icône `list-filter`,
  chevron) à droite de la recherche ; choix « Tous », « Agence », « Personnel ». La barre de droite devient
  pastille, **« Sélectionner »** (outline, icône `square-check`), « Ajouter un lien » (or).

## Sélection active (`Op97C`)

- « Sélectionner » devient « Annuler » ; « Ajouter un lien » est remplacé par « Tout sélectionner »
  (outline, `check-check`, « Tout désélectionner » une fois tout coché).
- Les cartes **personnelles** portent une case de 18 px à gauche du médaillon ; cochée : case or, bordure
  `#C9A24B80`, fond `#C9A24B14`. Le menu « ⋮ » et « Ouvrir » disparaissent de toutes les cartes.
- Les cartes **de l'agence** restent affichées, atténuées (opacité 0,5), sans case, **pour qui n'a pas `link:publish`**
  (la frame dessine cette vue). Avec `link:publish` (en plus de `link:delete`), elles ont leur case comme
  les liens personnels, quel qu'en soit l'auteur (changement du 23/10/2026).
- Barre flottante en bas : « 2 sélectionnés » avec une croix, et « Supprimer la sélection » en rouge (comme
  la sélection des clients, `VzbTt`).

## Carte (`Link Card …`)

- Fond `$bo-card`, rayon 12, padding 16, gap 12, vertical.
- Ligne du haut : médaillon 36 × 36 (rayon 9) avec une icône lucide, titre (14, 600), adresse sans `https://`
  en JetBrains Mono 11 muted, menu ⋮ 30 × 30.
- Description (12,5, muted), puis pied : badge à gauche, « Ouvrir » + `arrow-right` à droite. La carte
  entière mène au **navigateur intégré** (ci-dessous), pas à un nouvel onglet.
- **Lien de l'agence** : bordure `#C9A24B40`, médaillon `$bo-accent-soft` avec une icône or, badge or
  « Agence » (`megaphone`).
- **Lien personnel** : bordure `$bo-border`, médaillon `#F2ECE10F` avec une icône muted, badge neutre
  « Personnel » (`lock`).
- **Lien vers une page de l'application** (`/properties?…`, ajouté le 23/10/2026, non dessiné) : même carte,
  icône `app-window` au lieu du globe, adresse affichée telle quelle ; la carte mène directement à la page.
  L'aide du champ « Lien » de la modale : « Adresse complète (https:// ou http://) ou page de l'application
  (/properties?category=…). »
- Menu ⋮ : sur ses propres liens ; sur les liens Agence **seulement pour qui peut publier** (absent dans `c1nI03`).

## Modale « Ajouter un lien »

- Reprend la modale « Créer un compte » (`cDgvC`), largeur 520. Icône `bookmark-plus`, sous-titre « Le lien
  s'ouvrira dans le navigateur intégré. »
- Champs, dans cet ordre :
  1. **Titre** *, obligatoire ;
  2. **Description**, 50 caractères au plus, compteur `45/50` à droite du libellé (dessinée facultative) ;
  3. **Lien** *, obligatoire, icône `globe`, valeur en mono, aide « Adresse complète, en https:// ».
- **Switch « Public »** (direction seulement, affiché selon la permission) : encart à fond or léger, icône
  `megaphone`, aide « Visible par toute l'équipe, en tête de la liste. », switch or allumé.
- Pied : clé de permission en mono (`link:create · link:publish`, ou `link:create` seul), « Annuler »,
  « Ajouter le lien » (or).

## Navigateur intégré (`s13Zrq`, `b9TDQr`)

**Écart du 07/12/2026** (demande de l'utilisateur, trames non redessinées) : l'app n'a **plus de barre
d'adresse** (ni cadenas rouge pour `http://`), et « Nouvel onglet » est **caché**. La barre ne montre que
Précédent, Suivant et Recharger.

- Une page de l'app, dans le shell du back-office. Fil d'Ariane « Tableau de bord › Liens utiles › <titre du
  lien> », titre = titre du lien, sous-titre = sa description. Pas de pied de page « © 2026 » : le navigateur
  occupe toute la hauteur restante (`Main` gap 16, padding bas 28).
- Cadre `Browser` : fond `$bo-card`, rayon 12, bordure `$bo-border`, contenu rogné.
- Barre (`Browser Bar`, padding 8 × 10, gap 6, filet bas) : **Précédent**, **Suivant**, **Recharger** (32 × 32,
  rayon 8 ; un bouton sans effet est transparent et son icône grisée `#B4A89159`), puis l'**adresse du lien,
  en lecture seule** (hauteur 34, fond `#F2ECE105`, bordure `#F2ECE10F`, cadenas, adresse complète en
  JetBrains Mono 12,5), puis « Nouvel onglet » (bouton à bordure, `external-link`), avec l'infobulle
  « S'ouvre dans un nouvel onglet de votre navigateur » (fond crème `#F2ECE1`, texte `#17130F` 11,5 / 600).
- Précédent / Suivant suivent l'historique du site affiché. Dans l'app, **Précédent est grisé tant que le
  site n'a rien ajouté à l'historique** (un site à pages « en mémoire » ne s'y remonte pas) : la trame le
  dessine actif, c'est l'état d'un site qui a navigué.
- `Viewport` : la page du site, sur toute la place restante (l'exemple montre une fausse page de procédures).
- **Site qui refuse l'affichage** (`b9TDQr`, exemple Discord) : le cadre reste, avec Précédent et Suivant
  grisés, et un message au centre : médaillon `shield-off`, « Ce site ne s'affiche pas ici », « discord.gg refuse
  d'être affiché dans une autre application. Ouvrez-le dans un nouvel onglet de votre navigateur. », bouton or
  « Ouvrir dans un nouvel onglet » (le seul bouton or de cette page).
- **Adresse `http://`** (`CjTnL`) : adresse et cadenas ouvert en `$bo-danger`, médaillon `shield-alert` rouge,
  « Adresse non sécurisée », « Le navigateur intégré n'ouvre que les adresses en https://… », même bouton or.
  Le champ « Lien » de la modale accepte `https://` et `http://` (aide « Adresse complète, en https:// ou
  http:// »).

## Points ouverts

- La description est-elle obligatoire ?
- Clés RBAC : `link:create` pour tous, `link:publish` pour la direction ? (proposition, pas validée)
- Un lien public appartient-il à son auteur ou à toute la direction (qui peut le modifier ou le supprimer) ?
- Ordre des liens dans chaque groupe (date de création, ordre choisi par glisser ?).
- Pagination ou pas.
