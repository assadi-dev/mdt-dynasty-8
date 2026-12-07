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
- **Liens de pages sur `/properties`** : sous le compteur du défilement, un vrai lien par page de 12 (`?page=N`), pour qu'un
  moteur atteigne chaque fiche sans faire défiler. Le serveur rend la page demandée, avec son titre (« · page N ») et son
  adresse canonique ; au-delà de la dernière, redirection vers la dernière. Le défilement infini continue à partir de là.
  Les liens n'existent que sur le catalogue entier au tri par défaut : une liste filtrée ou triée garde `/properties` comme
  adresse canonique. **Écart avec la maquette**, qui ne voulait aucun bouton de pagination
  (`maquette/decisions/catalogue-biens.md`).

## Pas fait

- Photos : texte alternatif vide et aucun redimensionnement (`next/image` ne passe pas par la route des médias).
- Données structurées. Si on en ajoute : `WebSite` et fil d'Ariane seulement, jamais `RealEstateAgent` ni une offre, qui
  déclareraient une vraie entreprise.
- Hors du code : Google Search Console et Bing Webmaster Tools (valider le domaine, envoyer le sitemap), liens depuis des
  pages publiques du serveur, redirections si la V2 reprend le domaine de la V1.
- Contenu : le 07/12/2026, 73 des 110 biens catalogués de la base locale n'avaient aucun texte de description.
