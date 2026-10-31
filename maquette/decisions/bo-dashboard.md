# BO — Tableau de bord (`/dashboard`)

Maquette : `pencil-new.pen`, frame **`gdau6`** « BO Dashboard V4 - Opérationnel » (desktop 1440).
Version mobile : `GqPje` (390), pas encore implémentée.

Code : `app/(private)/dashboard/` — **données simulées** (`mocks/dashboard.mock.ts`), aucune feature ni
route pour l'instant. Implémentation par rangées.

## Rangée 1 (`lKcJ1`) — faite

Trois colonnes 300 / 416 / 380 (gap 16), reprises en `fr` sur `xl` ; sur `lg`, deux colonnes et le CA
passe dessous ; une colonne sur mobile.

| Bloc | Frame | Contenu |
|---|---|---|
| Revenu Total (vedette) | `VZBN6` | fond or plein `lux-gold`, médaillon ink + `dollar-sign`, montant 32 px, pastille d'évolution (`trending-up`) et « +16 191$ depuis le 14/09/2026 » |
| Mini KPIs | `gKtAZ` | 2 × 2 tuiles `surface-1` : Locations (`key`, « ce mois »), Ventes (`building`, « ce mois »), Total Clients (`users`, évolution en or), Semaine N (`calendar-days`, heure, « Sam 19 sept 2026 ») |
| Chiffre d'affaires en $ | `O9gKu` | titre + choix du mois, une barre par zone (Location LS, Location Blaine County), note « Part de chaque zone dans le CA du mois » |

Choix faits en codant :

- Montants au format de la maquette (« 1 125 257$ », dollar après) ; pourcentages au format français
  (« +1,44 % » au lieu de « +1.44% »).
- La tuile « Semaine » est l'horloge du lecteur (numéro de semaine ISO, heure à la minute), pas une donnée
  serveur ; vide pendant l'hydratation.
- Barres du CA : largeur = part réelle de la zone (la maquette étire la plus grande à 100 %). La zone en
  tête est en or, les autres en crème /30.
- Mois du CA : état local de la carte (janvier → mois en cours), pas dans l'URL. La maquette mobile prévoit
  un sélecteur de mois global : à revoir quand les autres cartes à mois arriveront.

## Rangées suivantes — à faire

- Rangée 2 (`tza2i`) : Annonces (`Z2EHbD`), Total Ventes Locations + graphique par jour (`WEgDe`).
- Rangée 3 (`UPmot`) : Top contributions (`Z0TUx`), Dernières Locations et Ventes (`mtQYe`).
