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
| Chiffre d'affaires en $ | `O9gKu` | titre + onglets Locations / Ventes (à la place du choix du mois de la maquette), une barre par type de transaction (la maquette en montre deux : Location LS, Location Blaine County), note en bas |

Choix faits en codant :

- Montants au format de la maquette (« 1 125 257$ », dollar après) ; pourcentages au format français
  (« +1,44 % » au lieu de « +1.44% »).
- La tuile « Semaine » est l'horloge du lecteur (numéro de semaine ISO, heure à la minute), pas une donnée
  serveur ; vide pendant l'hydratation.
- Carte du CA : **sans choix du mois** (retiré le 01/11/2026) ; le CA couvre **tous les contrats** (la page n'envoie aucune période, le 01/11/2026), non plus le seul mois en cours. Deux **onglets
  Locations / Ventes** (`commercialMode` `rental` / `sale`, Locations par défaut, état local de la carte) filtrent
  les types ; les deux modes arrivent dans la même requête, changer d'onglet n'en relance pas.
- Barres du CA : **une par type de transaction du mode choisi**, en bouclant sur tous ses types (ceux qui n'ont rien
  rapporté compris, à 0 %), dans leur ordre d'affichage. Largeur = part du type **dans le CA de ce mode** (la
  maquette étire la plus grande à 100 %). Le type en tête est en or, les autres en crème /30. Un mode sans CA affiche « Aucun chiffre d'affaires pour le moment. ». Note « Part de chaque type de transaction dans le chiffre d'affaires ».

## Rangées suivantes — à faire

- Rangée 2 (`tza2i`) : Annonces (`Z2EHbD`), Total Ventes Locations + graphique par jour (`WEgDe`).
- Rangée 3 (`UPmot`) : Top contributions (`Z0TUx`), Dernières Locations et Ventes (`mtQYe`).
