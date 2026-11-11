# Dynasty 8, l'application de l'agence immobilière de Los Santos

**Une vitrine pour les clients, un outil de travail pour l'équipe.**

Dynasty 8 est l'agence immobilière d'un serveur GTA RP (Flashback WL). J'ai conçu et développé son application web. C'est la V2 d'une application déjà utilisée en production par l'agence. Les écrans ont été entièrement repensés avec une identité visuelle noir et or, dans l'esprit d'une agence de luxe.

## Pour les joueurs : le catalogue public

Aucun compte n'est nécessaire.

- **Tous les biens de l'agence** : recherche, filtres (type, catégorie…), tri, et défilement continu.
- **Une fiche par bien** : galerie photo plein écran, description, état du bien et prix.
- **Le bien sur la carte de Los Santos**, placé avec les coordonnées du jeu.
- **Des sélections mises en avant** : « Nos Biens d'Exception » et une galerie par catégorie.
- **L'annuaire des décorateurs d'intérieur** : on les retrouve par nom ou par spécialité, et on voit leurs coordonnées pour les contacter.

## Pour l'équipe : le back-office

- **Biens** : ajout en 4 étapes avec photos (recadrage, ordre, photo de couverture), disponibilité, mise en ligne ou masquage, restauration pendant 30 jours après une suppression.
- **Locations et ventes** : suivi de chaque transaction (statut, clés remises, facture). La marge et les taxes sont figées au moment de la transaction, et le total est recalculé par le serveur pour éviter toute erreur de calcul.
- **Clients** : fiches clients et documents rattachés (images, PDF) avec aperçu intégré.
- **Équipe** : trombinoscope en cartes portrait, fiches employés (identité, photo, secteurs Nord/Sud).
- **Comptes et accès** : suspension avec motif et durée, mot de passe temporaire, déconnexion de tous les appareils.
- **Rôles hiérarchisés** : Admin, Patron, Manageur, Employé. Chacun ne gère que les rangs inférieurs et ne donne que les droits qu'il possède, comme dans une vraie organisation.
- **Marges, taxes et secteurs, types et catégories de biens, décorateurs** : tout se règle depuis l'interface, sans toucher au code.

## Ce que ça apporte à un serveur RP

- Un catalogue consultable à tout moment, même quand aucun agent n'est en ville.
- Un suivi propre des ventes et des locations, qui évite les oublis et les litiges.
- Des droits calqués sur la hiérarchie du métier.
- Une interface pensée pour le mobile comme pour le bureau.

## Sous le capot

Next.js 16 · React 19 · TypeScript · PostgreSQL · Drizzle ORM · Better Auth · Tailwind v4 et shadcn/ui · TanStack Query et Table · Leaflet (carte du jeu) · stockage S3 · tests Vitest et Playwright.

---

## Version courte (carte de portfolio)

> **Dynasty 8** : l'application complète d'une agence immobilière GTA RP. Un catalogue public des biens avec carte de Los Santos, et un back-office pour gérer les biens, les ventes et locations, les clients et l'équipe, avec des rôles hiérarchisés (Patron, Manageur, Employé). Next.js · PostgreSQL · Better Auth.
