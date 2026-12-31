export const comptes = {
  connexion: {
    titre: "Se connecter",
    description: "Connexion avec votre compte Yowyob : le même bouton sert pour le marché et pour votre campus.",
    seConnecter: "Se connecter avec Yowyob",
    pasDeCompte: "Pas encore de compte ?",
    creerCompte: "Créer un compte",
    aideYowauth: "Vous passez par YowAuth, le service de connexion de Yowyob : mot de passe, double authentification, vérification de l'e-mail et choix de votre organisation s'y font, puis vous revenez ici. Teaching/Education ne voit jamais votre mot de passe.",
    campusIndisponible: "Vous êtes connecté, mais le campus ne répond pas. Réessayez dans un instant.",
    erreurs: {
      expiree: "La connexion a pris trop de temps ou a été ouverte dans un autre navigateur. Recommencez.",
      invalide: "Ce retour de connexion n'est plus valable (lien déjà utilisé ou expiré). Recommencez.",
      refusee: "La connexion a été refusée. Si votre compte est suspendu, contactez votre institution ou l'administration de la plateforme.",
      indisponible: "Le service de connexion ne répond pas. Réessayez dans un instant.",
      configuration: "La connexion n'est pas encore configurée sur ce site. Prévenez l'équipe technique."
    }
  },
  profil: {
    titre: "Mon profil",
    description: "Les informations de votre compte et sa sécurité.",
    identite: "Identité",
    prenom: "Prénom",
    nom: "Nom",
    email: "E-mail",
    identifiant: "Identifiant",
    nonRenseigne: "Non renseigné",
    emailVerifie: "Adresse vérifiée",
    emailNonVerifie: "Adresse non vérifiée",
    aideNonVerifie: "Vérifiez votre adresse sur YowAuth, à votre prochaine connexion, pour recevoir vos factures et documents.",
    securite: "Sécurité",
    securiteYowauth: "Votre mot de passe, la double authentification et la vérification de votre adresse se gèrent sur YowAuth, le service de connexion de Yowyob. Teaching/Education ne les voit jamais.",
    compteYowyob: "Sécurité de mon compte Yowyob",
    compteYowyobDetail: "Sessions ouvertes, clés d'accès, appareils, applications connectées, export et fermeture du compte Yowyob.",
    nouvelOnglet: "(s'ouvre dans un nouvel onglet)",
    erreurs: {
      indisponible: "Le service ne répond pas. Réessayez dans un instant."
    }
  },
  consentement: {
    titre: "Politique de confidentialité",
    description: (version: string) => `Pour utiliser votre compte, acceptez la politique de confidentialité en vigueur (version ${version}).`,
    resume: [
      "Vos données servent à gérer votre compte, vos achats et vos accès aux formations.",
      "Elles ne sont jamais visibles des autres utilisateurs ni vendues.",
      "Vous pouvez à tout moment exporter vos données ou supprimer votre compte."
    ],
    accepter: "J'accepte",
    refuser: "Refuser et me déconnecter",
    erreur: "L'accord n'a pas pu être enregistré. Réessayez dans un instant."
  },
  suppression: {
    titre: "Supprimer mon compte",
    description: "La suppression est définitive et ne peut pas être annulée.",
    perimetre: "Cette suppression concerne vos données sur Teaching/Education. Votre compte Yowyob, lui, reste ouvert : pour le fermer, rendez-vous sur la page",
    consequences: [
      "Vous perdez l'accès à vos formations achetées et à votre progression.",
      "Vos commandes, factures et certificats sont conservés, sans vos données personnelles.",
      "Si un versement de vos gains est en cours, la suppression attend sa clôture."
    ],
    champ: (mot: string) => `Pour confirmer, saisissez ${mot}`,
    aide: "Votre compte Yowyob ne pourra plus être utilisé sur Teaching/Education : pour revenir, vous devrez créer un nouveau compte Yowyob.",
    bouton: "Supprimer définitivement mon compte",
    enCours: "Suppression…",
    differeeEtat: "Suppression en attente",
    differee: (date: string) => `Vous avez demandé la suppression de votre compte le ${date}. Elle sera effectuée dès que votre versement en cours sera clôturé ; vous serez alors déconnecté.`,
    erreurs: {
      confirmation: "Saisissez exactement le mot demandé pour confirmer.",
      indisponible: "La suppression n'a pas pu être enregistrée. Réessayez dans un instant."
    }
  },
  export: {
    titre: "Mes données",
    description: "Téléchargez une copie des données que Teaching/Education garde sur votre compte : consentements et activité sur la plateforme. L'archive est préparée en quelques instants, puis reste disponible 7 jours.",
    yowauth: "Votre identité (nom, e-mail, mot de passe) est gérée par Yowyob : elle s'exporte depuis votre compte Yowyob.",
    bouton: "Exporter mes données",
    enCours: "Demande…",
    demande: "Votre demande est enregistrée : l'archive sera prête dans quelques instants. Vous serez aussi prévenu par notification.",
    historique: "Vos demandes récentes",
    aucune: "Aucune demande d'export pour le moment.",
    demandeLe: (date: string) => `Demandé le ${date}`,
    disponibleJusquAu: (date: string) => `Disponible jusqu'au ${date}`,
    telecharger: "Télécharger",
    telechargerAria: (date: string) => `Télécharger l'archive demandée le ${date}`,
    etats: {
      EN_PREPARATION: "En préparation",
      PRET: "Prête",
      ECHEC: "Échec",
      EXPIRE: "Expirée"
    },
    aideEchec: "La préparation a échoué : demandez un nouvel export.",
    erreurs: {
      enCours: "Un export est déjà en préparation : patientez quelques instants.",
      indisponible: "La demande n'a pas pu être enregistrée. Réessayez dans un instant."
    },
    refus: {
      nonPret: "Cette archive est encore en préparation : réessayez dans quelques instants.",
      echec: "La préparation de cette archive a échoué : demandez un nouvel export.",
      expire: "Cette archive n'est plus disponible : demandez un nouvel export.",
      introuvable: "Cette archive est introuvable.",
      indisponible: "Le téléchargement n'a pas pu aboutir. Réessayez dans un instant."
    }
  },
  aide: {
    titre: "Aide",
    description: "Les réponses aux questions les plus fréquentes sur votre compte.",
    sections: [
      {
        titre: "Se connecter",
        texte: [
          "Teaching/Education utilise votre compte Yowyob : la connexion, la création de compte, le mot de passe et la double authentification se font sur Yowyob, jamais sur Teaching/Education.",
          "Si vous êtes membre d'une institution, choisissez votre campus après la connexion pour retrouver vos classes."
        ]
      },
      {
        titre: "Exporter mes données",
        texte: [
          "Depuis votre profil, rubrique « Mes données », demandez une copie des données que Teaching/Education garde sur votre compte. L'archive est prête en quelques instants et reste disponible 7 jours.",
          "Votre identité (nom, e-mail, mot de passe) est gérée par Yowyob : elle s'exporte depuis votre compte Yowyob."
        ]
      },
      {
        titre: "Supprimer mon compte",
        texte: [
          "La suppression de votre compte est définitive. Votre compte Yowyob ne pourra plus être utilisé sur Teaching/Education ; pour revenir, vous devrez créer un nouveau compte Yowyob.",
          "Depuis votre profil, rubrique « Supprimer mon compte », saisissez le mot demandé pour confirmer. Si un versement de vos gains est en cours, la suppression attend sa clôture.",
          "Vos commandes, factures et certificats sont conservés, sans vos données personnelles."
        ]
      },
      {
        titre: "Compte d'un campus",
        texte: [
          "Les données d'un membre d'institution relèvent de son institution : pour les exporter ou supprimer le compte, adressez-vous à l'administrateur de votre campus."
        ]
      }
    ],
    profil: "Ouvrir mon profil"
  },
  fermeture: {
    supprime: {
      titre: "Ce compte a été supprimé",
      texte: "Vous avez été déconnecté. Vos commandes, factures et certificats sont conservés sans vos données personnelles. Ce compte Yowyob ne peut plus être utilisé sur Teaching/Education : pour revenir, créez un nouveau compte Yowyob."
    },
    suspendu: {
      titre: "Ce compte est suspendu",
      texte: "Vous avez été déconnecté. Pour en connaître la raison ou demander son rétablissement, contactez votre institution ou l'administration de la plateforme."
    },
    accueil: "Retour à l'accueil",
    enCours: "Fermeture de votre session…",
    continuer: "Continuer"
  },
  choixInstitution: {
    titre: "Choisir un campus",
    description: "Votre compte appartient à plusieurs institutions. Choisissez celle où vous voulez travailler ; vous pourrez en changer plus tard.",
    roles: "Rôles",
    entrer: "Entrer",
    verifiee: "Institution vérifiée"
  },
  menu: {
    monProfil: "Mon profil",
    compte: "Mon compte",
    changerCampus: "Changer de campus",
    seDeconnecter: "Se déconnecter"
  }
};
