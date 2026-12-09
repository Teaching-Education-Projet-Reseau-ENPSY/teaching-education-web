import type { Dictionnaire } from "../fr";

export const comptes: Dictionnaire["comptes"] = {
  connexion: {
    titre: "Sign in",
    description: "Your marketplace account and your campus account are separate, even with the same email address.",
    ongletPublic: "Public account",
    ongletCampus: "Campus account",
    email: "Email",
    identifiantCampus: "Email or student ID",
    aideCampus: "Use the identifier from your institution's invitation.",
    motDePasse: "Password",
    afficherMotDePasse: "Show password",
    masquerMotDePasse: "Hide password",
    pasDeCompte: "No account yet?",
    creerCompte: "Create an account",
    seConnecter: "Sign in",
    connexionEnCours: "Signing in…",
    champsManquants: "Enter your identifier and your password.",
    identifiantsIncorrects: "These credentials do not match any account. Check them or reset your password.",
    bloque: "Too many attempts. Sign-in is blocked for a few minutes; try again later.",
    refuse: "This account is suspended or blocked. Contact your institution or the platform administrators.",
    indisponible: "The sign-in service is not responding. Try again in a moment.",
    aucunCampus: "This account does not belong to any campus. For the marketplace, use the “Public account” tab.",
    campusIndisponible: "You are signed in, but the campus is not responding. Try again in a moment."
  },
  inscription: {
    titre: "Create an account",
    description: "One account to buy courses and, later, sell your own. Your campus account, if you have one, stays separate.",
    prenom: "First name",
    nom: "Last name",
    email: "Email",
    motDePasse: "Password",
    aideMotDePasse: "At least 8 characters.",
    confirmation: "Confirm password",
    politique: "I accept the privacy policy: my data is used to manage my account and purchases, and I can export it or delete my account at any time.",
    creer: "Create my account",
    creationEnCours: "Creating…",
    dejaInscrit: "Already have an account?",
    seConnecter: "Sign in",
    erreurs: {
      champsManquants: "Enter your first name, last name, email and password.",
      emailInvalide: "This email address is not valid.",
      motDePasseCourt: "The password must be at least 8 characters long.",
      confirmationDifferente: "The two passwords do not match.",
      politiqueRefusee: "The account cannot be created without your agreement to the privacy policy.",
      emailUtilise: "An account already exists with this address.",
      refuse: "This information was rejected. Check it, especially the password.",
      indisponible: "The sign-up service is not responding. Try again in a moment."
    },
    emailUtiliseActions: "Sign in or reset your password."
  },
  verification: {
    titreEnvoye: "Check your inbox",
    envoye: (email: string) => `We sent a verification link to ${email}. Open it to activate your account.`,
    pasRecu: "Nothing received? Check your spam folder, or request a new link.",
    renvoyer: "Resend the link",
    renvoye: "A new link has been sent, if an unverified account exists at this address.",
    titreConfirmer: "Activate your account",
    confirmerDescription: "Confirm your email address to activate your account.",
    confirmer: "Activate my account",
    titreActive: "Account activated",
    active: "Your address is verified. You can now sign in.",
    titreExpire: "Link expired or already used",
    expire: "This link is no longer valid. Enter your address to receive a new one.",
    lienManquant: "This link is incomplete. Open the link from the email as is.",
    indisponible: "The service is not responding. Try again in a moment."
  },
  motDePasseOublie: {
    lien: "Forgot your password?",
    titre: "Forgot password",
    description: "Enter your account's email or username. We will send you a link to choose a new password.",
    identifiant: "Email or username",
    envoyer: "Send the link",
    envoiEnCours: "Sending…",
    envoye: "If an account matches, a reset link has just been sent. It is valid for a short time.",
    choixTitre: "Several accounts use this address",
    choixDescription: "Your marketplace account and your campus accounts are separate. Choose the one whose password you want to change.",
    choisir: "Reset this account",
    champManquant: "Enter your email or username.",
    expire: "The request has expired. Start again.",
    indisponible: "The service is not responding. Try again in a moment."
  },
  reinitialisation: {
    titre: "Choose a new password",
    nouveau: "New password",
    confirmation: "Confirm password",
    enregistrer: "Save",
    enregistrementEnCours: "Saving…",
    titreFait: "Password changed",
    fait: "Your new password is saved. You can now sign in.",
    expire: "This link is no longer valid. Request a new link.",
    nouveauLien: "Request a new link",
    refuse: "This password was rejected. Choose a longer or more varied one.",
    lienManquant: "This link is incomplete. Open the link from the email as is.",
    indisponible: "The service is not responding. Try again in a moment."
  },
  choixInstitution: {
    titre: "Choose a campus",
    description: "Your account belongs to several institutions. Choose the one you want to work in; you can switch later.",
    roles: "Roles",
    entrer: "Enter"
  },
  menu: {
    compte: "My account",
    changerCampus: "Switch campus",
    seDeconnecter: "Sign out"
  }
};
