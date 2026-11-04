# BO Comptabilité V4 — marges et taxes

Dessiné le 24/10/2026 dans `maquette/pencil-new.pen` (MCP `pencil`), sous « Gestion de l'entreprise › Comptabilité ». Le shell (sidebar, topbar) est copié de « BO Employés V4 » (`I06FEl`) ; l'entrée « Comptabilité » de la sidebar est active. Colonne de frames à x = 12520, sous les modales Employés (y de départ 46071) ; les deux frames mobiles à x = 14060.

**Renommée « Charges » le 24/10/2026, puis « Marges et taxes » le 04/11/2026** : dans l'app, la page s'appelle « Marges et taxes » et sa route est `/dashboard/margin-and-taxes` (`APP_PAGES.marginAndTaxes`, `core/page-and-routes.ts`) ; la ressource RBAC reste `charges` (`charges:read`…).

**Non dessiné (04/11/2026)** : le **type d'une taxe** (liste « Type » du formulaire, colonne « Type » du tableau, champ « Montant » en dollars quand le type est « Fixe ») a été ajouté dans le code après la maquette ; à dessiner dans la trame du formulaire de taxe et de l'onglet « Taxes ». Cf. `decisions/taxes.md`. Les frames ci-dessous portent encore « Comptabilité » (fil d'Ariane, titre, entrée de la sidebar, noms de frames) : à renommer dans Pencil.

## Frames

| Frame | ID | Taille | Contenu |
|---|---|---|---|
| BO Comptabilité V4 — Marges | `s1MplV` | 1440 × 835 | onglet Marges : tableau + simulateur |
| BO Comptabilité V4 — Taxes | `R1eX4n` | 1440 × 835 | onglet Taxes : tableau + simulateur |
| BO Comptabilité V4 — Modale Ajouter une marge | `o9VV7` | 1440 × 835 | modale 560 px (overlay `bDKIi`) |
| BO Comptabilité V4 — Mobile (390) — Marges | `ONIoK` | 390 × 1219 | liste en cartes, bouton flottant |
| BO Comptabilité V4 — Mobile (390) — Ajouter une marge | `z2ewXv` | 390 × 844 | feuille du bas (overlay `m9bcM`) |

## Décisions de conception

- **Une page, deux onglets** : « Marges » et « Taxes », dans la barre d'outils (contrôle segmenté de 38 px, comme le filtre d'état des Employés), chacun avec son compteur. L'onglet vit dans l'URL (`?view=`, nuqs) ; changer d'onglet repart d'une liste neuve. Le bouton or unique change de libellé avec l'onglet (« Ajouter une marge » / « Ajouter une taxe »).
- **Tableau, pas de cartes** sur desktop : il faut des colonnes et un tri (`name`, `value`, `createdAt`, cf. `decisions/types-de-transaction.md`). Colonnes **Marges** : case · MARGE (tri) · SENS · POURCENTAGE (tri) · menu ⋮. Colonnes **Taxes** : case · TAXE (tri) · TAUX (tri) · MODIFIÉE LE (tri) · menu ⋮. **Rectifié le 24/10/2026** : les colonnes « EXEMPLE SUR 400 $ » (marges) et « MONTANT SUR 400 $ » (taxes) sont retirées de `s1MplV`, `o9VV7` et `R1eX4n` ; le prix de base se simule dans le panneau de droite, et le prix d'exemple est la constante `BASE_PRICE` de `core/pricing.ts`. La ligne d'aperçu « Sur un bien à 400 $ → 320 $ » des cartes mobiles (`ONIoK`, `z2ewXv`) est retirée aussi (24/10/2026), et le bouton flottant recalé : le code n'affiche aucun exemple dans la liste. Le simulateur n'est pas dessiné sur mobile ; le code le place sous la liste. Pied : compteur à gauche, pagination des autres listes (copiée de `K33ZZ`) à droite. Tri par défaut : `createdAt` décroissant.
- **Le sens se lit sans la couleur** : chaque marge porte une pastille **icône + mot** (« Augmentation » avec `trending-up`, vert `#8FD3A0` ; « Réduction » avec `trending-down`, corail `#FF8A70`) **et** un signe devant le pourcentage (« + 10 % », « − 20 % »). La couleur renforce, elle ne porte pas seule l'information.
- **Simulateur** (panneau de 360 px à droite, à la place du panneau de détail des Employés) : il suit la ligne sélectionnée. Prix de base modifiable (400 $ par défaut), deux barres (base / résultat), détail « Prix de base · Réduction de 20 % · Prix final », et la **formule appliquée** en monospace (`400 − (400 × 20) ÷ 100 = 320`), identique à celle de `decisions/types-de-transaction.md` (multiplier avant de diviser). Pour une taxe : « Total avec taxe », `400 + (400 × 7) ÷ 100 = 428`.
- **Modale « Ajouter une marge »** (560 px, `disablePointerDismissal`, un seul bouton « Ajouter la marge », pas d'« Annuler » : règle du 22/10/2026) : Nom* · **Sens de la marge*** en deux grandes cartes à choix unique (radio, icône, phrase d'explication : « Le prix augmente / baisse de ce pourcentage. ») · **Pourcentage*** : champ numérique 0–100 avec signe et « % », et un curseur ; en dessous, un **aperçu en direct** (« 400 $ → 320 $ », écart « − 80 $ », formule). Le choix du sens colore le signe, le curseur et l'aperçu. Le pied rappelle la clé `transaction-type:create` (annotation de conception). « Modifier » réutilise la même fenêtre, préremplie.
- **Responsive** :
  - **≥ 1280 px** : tableau + simulateur côte à côte, comme ci-dessus.
  - **Tablette** (à dessiner si besoin) : le simulateur passe sous le tableau.
  - **Mobile 390 px** : l'onglet devient un contrôle segmenté pleine largeur (44 px) ; recherche + bouton de filtre du sens (44 × 44) ; compteur à gauche, tri (« Récentes ») à droite ; **une carte par marge** (médaillon de sens, nom, pastille, pourcentage en grand, ligne d'aperçu, retirée depuis) ; le bouton d'ajout devient un **bouton flottant** au-dessus de la barre d'onglets (le seul bouton or de la page) ; « Comptabilité » se range sous « Plus ». L'aperçu reste dans la feuille.
  - **Feuille du bas** mobile : même formulaire, mais le choix du sens est un **contrôle segmenté** (52 px), le pourcentage a un **stepper − / +** (zones de 48 px) au-dessus du curseur, et le bouton de validation prend toute la largeur.
- Cibles tactiles ≥ 44 px sur mobile (menu ⋮ des cartes, boutons − / + du stepper, bouton de filtre).

## Données de la maquette (fictives)

- Marges : les six types de `transaction_types` (Location / Ventes × LS, Las Venturas, Blaine County). Blaine County : `20` + `decrease`, d'après le seed. **Les quatre autres sont dessinés avec des valeurs d'illustration** (LS 10 % / 15 %, Las Venturas 5 % / 8 %, tous `increase`) : en base elles valent `0` en attendant les vraies valeurs.
- Taxes : « Taxe de luxe » 10 %, « Taxe de vente » 7 %, « Taxe foncière » 3 % — **noms et taux inventés** pour la maquette.

## Points ouverts

- **Table `taxes` créée le 24/10/2026** (`database/drizzle/schemas/taxes.ts`, migration `0017_taxes.sql`) : `id` (texte, UUID), `name`, `value` (entier, comme `transaction_types.value`), `description` (nullable), `...timestamps`, nom unique parmi les taxes non supprimées (casse ignorée). **La feature `taxes/`, ses routes et la ressource RBAC `tax` existent depuis** (cf. `decisions/taxes.md`) ; la maquette n'a pas de champ « description » (à ajouter au formulaire et peut-être au panneau). Calcul de même forme que les marges (ajouté au prix). À valider : une taxe est-elle seulement un taux, ou s'applique-t-elle à un type de bien / de transaction ? s'ajoute-t-elle après la marge ? Clés RBAC proposées : `tax:read|create|update|delete`.
- **Ressources RBAC de la page** : les marges sont les types de transaction (`transaction-type:*`, proposition non validée) ; le libellé « marge » est celui de l'écran, la table reste `transaction_types`. Décider si l'entrée de menu « Comptabilité » demande `transaction-type:read` ou une ressource `accounting:*` (listée dans `CLAUDE.md`).
- **Arrondi** du total (`Math.round`, cf. `decisions/types-de-transaction.md`) : l'aperçu de la maquette n'a que des totaux entiers.
- **Suppression** : la fenêtre de confirmation commune (liste « Prénom Nom »… ici les noms de marges) n'est pas redessinée ; elle suit `ConfirmModalContent`. Règle « type utilisé par une transaction » à poser quand `transactions/` existera.
- **Modale « Ajouter une taxe »** non dessinée : la modale des marges sans le choix du sens (Nom*, Taux*, aperçu).
- **État vide / chargement / erreur** de la liste et du simulateur : non dessinés (squelettes de 5 lignes, `ListError` « Réessayer », comme les autres listes).
- Le nom du compte dans la sidebar copiée (« Admin Admin ») est celui de la trame source.
