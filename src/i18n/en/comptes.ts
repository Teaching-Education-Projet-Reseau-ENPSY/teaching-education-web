import type { Dictionnaire } from "../fr";

export const comptes: Dictionnaire["comptes"] = {
  connexion: {
    titre: "Sign in",
    description: "Sign in with your Yowyob account: the same button works for the marketplace and for your campus.",
    seConnecter: "Sign in with Yowyob",
    pasDeCompte: "No account yet?",
    creerCompte: "Create an account",
    aideYowauth: "You go through YowAuth, Yowyob's sign-in service: password, two-factor authentication, email verification and the choice of your organization happen there, then you come back here. Teaching/Education never sees your password.",
    campusIndisponible: "You are signed in, but the campus is not responding. Try again in a moment.",
    erreurs: {
      expiree: "Sign-in took too long or was opened in another browser. Start again.",
      invalide: "This sign-in return is no longer valid (link already used or expired). Start again.",
      refusee: "Sign-in was refused. If your account is suspended, contact your institution or the platform administration.",
      indisponible: "The sign-in service is not responding. Try again in a moment.",
      configuration: "Sign-in is not configured on this site yet. Let the technical team know."
    }
  },
  profil: {
    titre: "My profile",
    description: "Your account information and its security.",
    identite: "Identity",
    prenom: "First name",
    nom: "Last name",
    email: "Email",
    identifiant: "Username",
    nonRenseigne: "Not provided",
    emailVerifie: "Address verified",
    emailNonVerifie: "Address not verified",
    aideNonVerifie: "Verify your address on YowAuth the next time you sign in, to receive your invoices and documents.",
    securite: "Security",
    securiteYowauth: "Your password, two-factor authentication and the verification of your address are managed on YowAuth, Yowyob's sign-in service. Teaching/Education never sees them.",
    compteYowyob: "My Yowyob account security",
    compteYowyobDetail: "Open sessions, passkeys, devices, connected applications, export and closure of your Yowyob account.",
    nouvelOnglet: "(opens in a new tab)",
    erreurs: {
      indisponible: "The service is not responding. Try again in a moment."
    }
  },
  consentement: {
    titre: "Privacy policy",
    description: (version: string) => `To use your account, accept the privacy policy in force (version ${version}).`,
    resume: [
      "Your data is used to manage your account, your purchases and your access to courses.",
      "It is never visible to other users and never sold.",
      "You can export your data or delete your account at any time."
    ],
    accepter: "I accept",
    refuser: "Decline and sign out",
    erreur: "Your agreement could not be saved. Try again in a moment."
  },
  suppression: {
    titre: "Delete my account",
    description: "Deletion is permanent and cannot be undone.",
    perimetre: "This deletion covers your data on Teaching/Education. Your Yowyob account itself stays open: to close it, go to the page",
    consequences: [
      "You lose access to the courses you bought and to your progress.",
      "Your orders, invoices and certificates are kept, without your personal data.",
      "If a payout of your earnings is in progress, deletion waits until it is closed."
    ],
    champ: (mot: string) => `To confirm, type ${mot}`,
    aide: "Your Yowyob account can no longer be used on Teaching/Education: to come back, you will need to create a new Yowyob account.",
    bouton: "Permanently delete my account",
    enCours: "Deleting…",
    differeeEtat: "Deletion pending",
    differee: (date: string) => `You asked to delete your account on ${date}. It will be done as soon as your payout in progress is closed; you will then be signed out.`,
    erreurs: {
      confirmation: "Type exactly the requested word to confirm.",
      indisponible: "The deletion could not be saved. Try again in a moment."
    }
  },
  export: {
    titre: "My data",
    description: "Download a copy of the data Teaching/Education keeps about your account: consents and activity on the platform. The archive is ready in a few moments, then stays available for 7 days.",
    yowauth: "Your identity (name, email, password) is managed by Yowyob: export it from your Yowyob account.",
    bouton: "Export my data",
    enCours: "Requesting…",
    demande: "Your request has been recorded: the archive will be ready in a few moments. You will also get a notification.",
    historique: "Your recent requests",
    aucune: "No export requested yet.",
    demandeLe: (date: string) => `Requested on ${date}`,
    disponibleJusquAu: (date: string) => `Available until ${date}`,
    telecharger: "Download",
    telechargerAria: (date: string) => `Download the archive requested on ${date}`,
    etats: {
      EN_PREPARATION: "Being prepared",
      PRET: "Ready",
      ECHEC: "Failed",
      EXPIRE: "Expired"
    },
    aideEchec: "Preparation failed: request a new export.",
    erreurs: {
      enCours: "An export is already being prepared: please wait a few moments.",
      indisponible: "Your request could not be recorded. Please try again in a moment."
    },
    refus: {
      nonPret: "This archive is still being prepared: try again in a few moments.",
      echec: "This archive could not be prepared: request a new export.",
      expire: "This archive is no longer available: request a new export.",
      introuvable: "This archive could not be found.",
      indisponible: "The download could not be completed. Please try again in a moment."
    }
  },
  aide: {
    titre: "Help",
    description: "Answers to the most frequent questions about your account.",
    sections: [
      {
        titre: "Signing in",
        texte: [
          "Teaching/Education uses your Yowyob account: signing in, creating an account, your password and two-factor authentication are handled on Yowyob, never on Teaching/Education.",
          "If you are a member of an institution, choose your campus after signing in to find your classes."
        ]
      },
      {
        titre: "Exporting my data",
        texte: [
          "From your profile, under “My data”, request a copy of the data Teaching/Education keeps about your account. The archive is ready in a few moments and stays available for 7 days.",
          "Your identity (name, email, password) is managed by Yowyob: export it from your Yowyob account."
        ]
      },
      {
        titre: "Deleting my account",
        texte: [
          "Deleting your account is permanent. Your Yowyob account can no longer be used on Teaching/Education; to come back, you will need to create a new Yowyob account.",
          "From your profile, under “Delete my account”, type the requested word to confirm. If a payout of your earnings is in progress, the deletion waits until it is closed.",
          "Your orders, invoices and certificates are kept, without your personal data."
        ]
      },
      {
        titre: "Campus accounts",
        texte: [
          "The data of an institution member belongs to their institution: to export it or delete the account, contact your campus administrator."
        ]
      }
    ],
    profil: "Open my profile"
  },
  fermeture: {
    supprime: {
      titre: "This account has been deleted",
      texte: "You have been signed out. Your orders, invoices and certificates are kept without your personal data. This Yowyob account can no longer be used on Teaching/Education: to come back, create a new Yowyob account."
    },
    suspendu: {
      titre: "This account is suspended",
      texte: "You have been signed out. To find out why or to ask for it to be restored, contact your institution or the platform administration."
    },
    accueil: "Back to home",
    enCours: "Closing your session…",
    continuer: "Continue"
  },
  choixInstitution: {
    titre: "Choose a campus",
    description: "Your account belongs to several institutions. Choose the one you want to work in; you can switch later.",
    roles: "Roles",
    entrer: "Enter",
    verifiee: "Verified institution"
  },
  menu: {
    monProfil: "My profile",
    compte: "My account",
    changerCampus: "Switch campus",
    seDeconnecter: "Sign out"
  }
};
