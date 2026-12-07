# Référencement du catalogue public

Mis en place le 07/12/2026, sur la branche `feat/referencement`.

## Ce qui est décidé

- **Le site se présente comme celui d'un serveur de jeu** : titres et descriptions disent « GTA RP Flashback WL ». Sur
  « Dynasty 8 » seul, la concurrence est celle des pages sur GTA ; et un visiteur ne doit pas croire à une vraie agence.
- **`/sitemap.xml`** (`app/sitemap.ts`) : accueil, `/properties`, `/decorators` et la fiche de chaque bien catalogué (en
  ligne, avec une photo), lus par `PropertiesServicesImpl.catalogCollections` page par page. Annoncé par `robots.txt`. Les
  deux sont rendus à chaque demande (`connection()`) : sans cela Next les figerait au build, avec l'adresse et les biens
  du build. L'adresse publique est `BETTER_AUTH_URL`, comme `metadataBase`.
- **Textes des pages fixes** : le champ `seo` d'`APP_PAGES` (titre et description de 120 à 160 caractères), à part de
  `label` et `description`, courts, que l'interface affiche.
- **Description d'une fiche** (`properties/[id]/services/catalog-property.utils.ts`) : l'accroche et le début du texte,
  complétés, si la place reste, par « Bien meublé à louer ou à vendre, coffre de N kg », puis l'agence et le serveur.
- **Adresse canonique** sur l'accueil, `/properties`, `/decorators` et les fiches : les variantes filtrées ne comptent que
  pour une page.
- **Partage d'une fiche** : la photo de couverture (route des médias, publique pour un bien en ligne). Les autres pages
  gardent la carte du site. Une page qui définit `openGraph` remplace celui de la racine **en entier** : passer par
  `generateTitleMetadata({ shareImage })`.
- **`/connexion` en `noindex`**, mais explorable : un moteur doit pouvoir lire la balise.
- **Biens d'exception** : les cartes de l'accueil mènent à la fiche.
- **Page 404 du site** (`app/not-found.tsx`) : en français, avec un retour vers l'accueil et vers les biens, à la place de
  celle de Next en anglais. Sans barre ni pied de page et sans composant client : ce que la 404 racine importe est chargé
  par toutes les pages. Elle partage `NotFoundScreen` (`app/(public)/catalog/components/`) avec « Bien introuvable ».
- **Pas de liens de pages sur `/properties`** : essayés puis retirés le 07/12/2026, à la demande de l'utilisateur, qui
  garde le seul défilement infini (conforme à la maquette). Les moteurs trouvent les fiches par `/sitemap.xml` ; la page
  `/properties` n'en lie elle-même que les 12 premières.

## Vitesse et détails (07/12/2026, après un passage du plugin `claude-seo`)

- **Premières photos des grilles** (`/properties`, `/decorators`) : les quatre premières ne sont plus différées, la première
  est prioritaire (`app/(public)/catalog/lib/photo-loading.ts`).
- **Entrée du Hero en CSS** (`hero-entrance.module.css`) : même enchaînement, mais le texte n'attend plus le JavaScript.
- **Photos de la fiche décrites** : « Nom du bien, photo 2 sur 7 ». Les cartes gardent un texte vide, le nom est à côté.
- **`robots.txt`** : plus de `Allow: /`, qui annulait les interdictions chez un robot arrêté à la première règle.

Mesure du temps avant l'élément principal, mobile simulé (1,6 Mbit/s, processeur 4 fois plus lent), serveur local, médiane
de trois passages : accueil 5,4 → 3,0 s, `/properties` 4,3 → 3,0 s, `/decorators` 3,7 → 2,5 s, fiche 5,5 s (inchangée : c'est
le poids de la photo).

## Pas fait

- Photos : aucun redimensionnement (`next/image` ne passe pas par la route des médias).
- Données structurées. Si on en ajoute : `WebSite` et fil d'Ariane seulement, jamais `RealEstateAgent` ni une offre, qui
  déclareraient une vraie entreprise.
- Hors du code : Google Search Console et Bing Webmaster Tools (valider le domaine, envoyer le sitemap), liens depuis des
  pages publiques du serveur, redirections si la V2 reprend le domaine de la V1.
- Contenu : le 07/12/2026, 73 des 110 biens catalogués de la base locale n'avaient aucun texte de description.
