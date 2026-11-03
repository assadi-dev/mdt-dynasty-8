// Textes de l'installation de l'app (PWA) : carte « Installer le MDT » de l'onglet Préférences de
// « Mon profil » et toasts de `InstallAppProvider` (`components/shared/Pwa/`).
export const INSTALL_APP = {
  title: "Installer le MDT",
  description:
    "Ajoutez Dynasty 8 à votre appareil : il s'ouvre dans sa propre fenêtre, comme une application, sans barre d'adresse.",
  button: {
    install: "Installer",
    pending: "Installation…",
  },
  hint: {
    available:
      "Une icône est ajoutée à vos applications, ou à l'écran d'accueil sur mobile.",
    // Firefox, Safari sur Mac, ou Chrome qui ne l'a pas (ou plus) proposée (refus, session déjà installée).
    unavailable:
      "Votre navigateur ne propose pas l'installation pour l'instant. Rechargez la page, ou ouvrez son menu et choisissez « Installer l'application ».",
  },
  installed: {
    title: "MDT installé sur cet appareil",
    description:
      "Ouvrez-le depuis vos applications ou l'écran d'accueil.",
  },
  // iPhone et iPad n'ont pas de bouton d'installation : tout passe par Safari.
  ios: {
    intro: "Sur iPhone et iPad, l'installation se fait depuis Safari :",
    steps: [
      "Touchez Partager",
      "Choisissez « Sur l'écran d'accueil »",
      "Touchez Ajouter",
    ],
  },
  success: {
    install: {
      title: "MDT installé",
      description: "Retrouvez-le dans vos applications.",
    },
  },
  // Refus dans la fenêtre du navigateur : ni un succès ni un échec.
  dismissed: {
    title: "Installation annulée",
    description: "Rechargez la page pour la proposer de nouveau.",
  },
  error: {
    install: {
      title: "Installation impossible",
      description: "Utilisez le menu de votre navigateur pour installer l'application.",
    },
  },
} as const
