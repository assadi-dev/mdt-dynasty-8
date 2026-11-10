// Textes des documents d'un client (fiche client, vue Documents). `success` / `error` : les toasts d'une action ;
// l'erreur reste générique, le détail d'un refus (4xx) s'ajoute en description (`userFacingMessage`).
// Un fichier n'a ici ni titre ni nom écrits : ils viennent de l'utilisateur et de la base.
export const CLIENT_DOCUMENT = {
  success: {
    create: "Document ajouté.",
    // Plusieurs fichiers ajoutés d'un coup : « 3 documents ajoutés. »
    createMany: (count: number) => `${count} documents ajoutés.`,
    delete: "Document supprimé.",
  },
  error: {
    create: "Impossible d'ajouter le document.",
    createMany: "Impossible d'ajouter les documents.",
    delete: "Impossible de supprimer le document.",
  },
  // Une partie seulement des fichiers a été ajoutée : « 2 documents sur 3 ajoutés. »
  partial: {
    createMany: (done: number, total: number) =>
      `${done} document${done > 1 ? "s" : ""} sur ${total} ajouté${done > 1 ? "s" : ""}.`,
  },
  button: {
    add: "Ajouter un fichier",
    next: "Suivant",
    back: "Retour",
    save: "Ajouter",
    saving: "Envoi en cours…",
    // Pendant l'envoi de plusieurs fichiers : « Envoi 3 sur 10… »
    progress: (done: number, total: number) => `Envoi ${done} sur ${total}…`,
    delete: "Supprimer",
    deleting: "Suppression…",
    open: "Ouvrir dans un onglet",
  },
  list: {
    label: "Documents du client",
  },
  search: {
    label: "Rechercher un fichier",
    placeholder: "Rechercher un fichier...",
    reset: "Effacer la recherche",
  },
  empty: {
    title: "Aucun document",
    description: "Les fichiers ajoutés à ce client apparaîtront ici.",
    searchTitle: "Aucun résultat",
    searchDescription: "Aucun document ne correspond à votre recherche.",
  },
  card: {
    // « Uploadé le 19-09-2026 à 02:18 »
    uploadedAt: (date: string) => `Uploadé le ${date}`,
    open: (title: string) => `Ouvrir le document ${title}`,
  },
  // La fenêtre d'ajout, multiple (10 fichiers au plus) et en deux étapes : les fichiers (zone de dépôt), puis le titre et
  // la description facultatifs de chacun.
  form: {
    title: "Ajouter des fichiers",
    description:
      "Chaque fichier devient un document de la fiche, enregistré tel quel, sans recadrage.",
    steps: {
      label: "Étapes de l'ajout",
      names: ["Fichiers", "Informations"],
    },
    dropzone: {
      title: "Cliquez ou glissez vos fichiers ici",
      paste: "Vous pouvez aussi coller vos fichiers dans la zone",
      // Quand les 10 fichiers sont là : un clic n'ouvre plus le sélecteur.
      full: "Le maximum est atteint : retirez un fichier pour en ajouter",
      // « PNG · JPG · WebP · AVIF · PDF · 5 Mo maximum par fichier · 10 fichiers au plus » : la taille et le nombre
      // viennent des limites du schéma.
      formats: "PNG · JPG · WebP · AVIF · PDF",
      maxSize: "maximum par fichier",
      maxFiles: "fichiers au plus",
    },
    // Le décompte des fichiers choisis : « 3 / 10 fichiers ».
    count: (count: number, max: number) =>
      `${count} / ${max} fichier${count > 1 ? "s" : ""}`,
    list: "Fichiers choisis",
    removeFile: (name: string) => `Retirer ${name}`,
    // Pourquoi un fichier n'a pas été pris (le nom du fichier précède) : « facade.gif : format non accepté. »
    rejection: {
      type: "format non accepté.",
      size: "dépasse 5 Mo.",
      count: "le maximum de fichiers est atteint.",
      duplicate: "déjà choisi.",
      other: "fichier refusé.",
    },
    // Au-delà, les refus se résument : « et 2 autres fichiers refusés ».
    rejectionsMore: (count: number) =>
      `et ${count} autre${count > 1 ? "s" : ""} refusé${count > 1 ? "s" : ""}.`,
    titleLabel: "Titre (facultatif)",
    // Quand le titre reste vide, le nom du fichier le remplace : le champ le dit dans son placeholder.
    titlePlaceholder: "Le nom du fichier si vide",
    descriptionLabel: "Description (facultative)",
    descriptionPlaceholder: "Une précision sur ce document…",
  },
  // La fenêtre d'aperçu : le fichier, sa description, « Ouvrir » et « Supprimer ».
  preview: {
    description: "Description",
    imageAlt: (title: string) => `Aperçu du document ${title}`,
    // Une image : un clic l'ouvre dans la visionneuse plein écran (zoom, glisser, Échap pour fermer).
    zoomImage: (title: string) => `Agrandir l'image ${title}`,
    zoomImageHint: "Agrandir",
    pdfTitle: (title: string) => `Aperçu du document ${title}`,
    unavailable: "L'aperçu n'est pas disponible pour ce format.",
    // Le lecteur PDF : pages à la suite, zoom (boutons, Ctrl / ⌘ + molette, pincement, + − 0 au clavier).
    pdf: {
      toolbar: "Outils du lecteur PDF",
      pages: "Pages du document",
      // « Page 2 / 5 »
      page: (current: number, total: number) => `Page ${current} / ${total}`,
      zoomIn: "Zoomer",
      zoomOut: "Dézoomer",
      // « 125 % » : le zoom, 100 % étant la largeur de la fenêtre.
      zoomLevel: (percent: number) => `${percent} %`,
      fit: "Ajuster à la largeur",
      loading: "Chargement du PDF…",
      error: "Impossible d'afficher ce PDF.",
      errorHint: "Ouvrez-le dans un onglet pour le lire.",
    },
  },
  // La confirmation de suppression : le fichier est retiré du stockage, sans retour.
  dialog: {
    deleteTitle: "Supprimer ce document ?",
    deleteDescription:
      "Le fichier sera retiré définitivement du dossier du client. Cette action est irréversible.",
  },
  // La taille d'un fichier, en Ko (« 245 Ko », « 1 240 Ko ») : un fichier de moins de 1 Ko compte pour 1.
  unit: "Ko",
} as const
