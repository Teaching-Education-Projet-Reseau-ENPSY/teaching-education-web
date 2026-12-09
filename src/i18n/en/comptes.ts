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
