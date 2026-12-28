export const structure = {
  marche: {
    navigation: "Marché public",
    accueil: "Accueil",
    catalogue: "Catalogue",
    mesAchats: "Mes achats",
    vendre: "Vendre une formation",
    verifier: "Vérifier un document",
    monCampus: "Mon campus",
    seConnecter: "Se connecter",
    menu: "Menu",
    ouvrirMenu: "Ouvrir le menu",
    piedDescription: "Formations à l'unité, campus privés des institutions, documents vérifiables. Paiement Mobile Money, prix en FCFA.",
    aide: "Aide",
    piedMarche: "Le marché",
    piedCredits: "Teaching/Education, projet académique ENSPY, cours de réseaux."
  },
  campus: {
    navigation: "Navigation du campus",
    monCampus: "Votre campus",
    espacePriveGenerique: "Espace privé de votre institution : son contenu n'est visible que par ses membres et n'apparaît jamais dans le catalogue public.",
    marchePublic: "Marché public",
    institutionVerifiee: "Institution vérifiée, campus privé",
    espacePrive: (sigle: string) => `Espace privé de l'${sigle} : son contenu n'est visible que par ses membres et n'apparaît jamais dans le catalogue public.`,
    accueil: "Accueil",
    mesClasses: "Mes classes",
    devoirs: "Devoirs",
    mesNotes: "Mes notes",
    classesEnseignees: "Classes enseignées",
    depotsACorriger: "Dépôts à corriger",
    saisieNotes: "Saisie des notes",
    tableauDeBord: "Tableau de bord",
    structureAcademique: "Structure",
    programmes: "Programmes",
    classes: "Classes",
    membres: "Membres",
    documents: "Documents délivrés",
    sectionEtudiant: "Mes études",
    sectionFormateur: "Enseignement",
    plus: "Plus",
    sectionAdministrateur: "Administration"
  },
  roles: {
    ADMINISTRATEUR: "Administrateur",
    FORMATEUR: "Formateur",
    ETUDIANT: "Étudiant"
  }
};
