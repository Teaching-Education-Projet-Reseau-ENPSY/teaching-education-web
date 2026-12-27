import type { Dictionnaire } from "../fr";

export const structure: Dictionnaire["structure"] = {
  marche: {
    navigation: "Public marketplace",
    accueil: "Home",
    catalogue: "Catalogue",
    mesAchats: "My purchases",
    vendre: "Sell a course",
    verifier: "Verify a document",
    monCampus: "My campus",
    seConnecter: "Sign in",
    menu: "Menu",
    ouvrirMenu: "Open menu",
    piedDescription: "Courses by the unit, private campuses for institutions, verifiable documents. Mobile Money payment, prices in FCFA.",
    aide: "Help",
    piedMarche: "Marketplace",
    piedCredits: "Teaching/Education, ENSPY academic project, networks course."
  },
  campus: {
    nonRelie: "This campus is not linked to Yowyob yet",
    nonRelieDetail: "Your classes and resources remain available. Yowyob services (payments, shared files) will be once your institution is linked.",
    navigation: "Campus navigation",
    monCampus: "Your campus",
    espacePriveGenerique: "Private space of your institution: its content is visible only to its members and never appears in the public catalogue.",
    marchePublic: "Public marketplace",
    institutionVerifiee: "Verified institution, private campus",
    espacePrive: (sigle: string) => `Private space of ${sigle}: its content is visible only to its members and never appears in the public catalogue.`,
    accueil: "Home",
    mesClasses: "My classes",
    devoirs: "Assignments",
    mesNotes: "My grades",
    classesEnseignees: "Classes I teach",
    depotsACorriger: "Submissions to grade",
    saisieNotes: "Grade entry",
    tableauDeBord: "Dashboard",
    structureAcademique: "Structure",
    programmes: "Programmes",
    classes: "Classes",
    membres: "Members",
    documents: "Issued documents",
    sectionEtudiant: "My studies",
    sectionFormateur: "Teaching",
    plus: "More",
    sectionAdministrateur: "Administration",
    notifications: "Notifications",
    plateforme: "Platform",
    suspensions: "Suspensions",
    parametresPlateforme: "Settings",
    supportAcces: "Support access",
    journalActions: "Log",
    sectionPlateforme: "Platform administration"
  },
  roles: {
    ADMINISTRATEUR: "Administrator",
    FORMATEUR: "Trainer",
    ETUDIANT: "Student"
  }
};
