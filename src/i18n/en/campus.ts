import type { Dictionnaire } from "../fr";

export const campus: Dictionnaire["campus"] = {
  accueil: {
    titre: "My campus",
    description: "Your classes and their resources. Assignments and grades come with the assessment module.",
    mesClasses: "My classes",
    toutesLesClasses: "All my classes"
  },
  classes: {
    titre: "My classes",
    description: "The virtual classes your institution enrolled you in.",
    annee: (annee: string) => `Year ${annee}`,
    archivees: "Archived classes",
    consultationSeule: "read only",
    aucune: "No class yet",
    aucuneDetail: "Your institution will add you to your classes: they will appear here."
  },
  classe: {
    filAriane: "Breadcrumb",
    description: (annee: string) => `Year ${annee}. Resources published by your trainers, most recent first.`,
    archivee: "Archived class: read only.",
    aucune: "No resource yet",
    aucuneDetail: "You will be notified as soon as a trainer publishes a course sheet, a tutorial or a quiz.",
    version: (n: number) => `version ${n}`,
    publieeLe: (date: string) => `published on ${date}`,
    aRendre: (date: string) => `Due before ${date}`,
    fichierBientot: "Opening the file will be available soon",
    plusMembre: "You are no longer part of this class",
    plusMembreDetail: "Your institution removed you from it. Its resources are no longer available to you."
  },
  formateur: {
    classesTitre: "Classes I teach",
    classesDescription: "The virtual classes your institution assigned you to as a trainer.",
    aucuneClasse: "No class assigned",
    aucuneClasseDetail: "Your institution's administrator will assign you to your classes: they will appear here.",
    classeDescription: (annee: string) => `Year ${annee}. Prepare your resources as drafts, then publish them for your students.`,
    membres: (formateurs: number, etudiants: number) =>
      `${etudiants} student${etudiants === 1 ? "" : "s"}, ${formateurs} trainer${formateurs === 1 ? "" : "s"}`,
    archivee: "Archived class: read only, no resource can be added or published any more.",
    nonAffecte: "You are not assigned to this class",
    nonAffecteDetail: "Only trainers assigned by the administrator can manage its resources.",
    ressources: "Resources",
    aucuneRessource: "No resource yet",
    aucuneRessourceDetail: "Add a course sheet, a tutorial or a quiz: it stays a draft until you publish it.",
    etats: { BROUILLON: "Draft", PUBLIEE: "Published", ARCHIVEE: "Archived" },
    creeeLe: (date: string) => `created on ${date}`,
    ajout: {
      titre: "Add a resource",
      champTitre: "Title",
      champType: "Type",
      choisirType: "Choose a type",
      champEcheance: "Due date (optional)",
      aideEcheance: "For a tutorial or a quiz: shown to students.",
      fichier: "Attached files will come with file upload. For now, a resource only has a title, a type and a due date.",
      bouton: "Add as draft",
      enCours: "Adding…",
      ajoutee: (titre: string) => `“${titre}” was added as a draft. Publish it so your students can see it.`,
      erreurs: {
        titre: "Enter a title of at most 255 characters.",
        type: "Choose the type of the resource.",
        echeance: "The due date is not a valid date."
      }
    },
    publier: "Publish",
    publication: "Publishing…",
    supprimer: "Delete",
    confirmerSuppression: "Confirm deletion",
    annuler: "Cancel",
    suppressionEnCours: "Deleting…",
    questionSuppression: (titre: string) => `Delete “${titre}”? Students will no longer see it.`,
    refus: {
      nonAffecte: "You are no longer assigned to this class: nothing was changed.",
      introuvable: "This resource no longer exists. Reload the page.",
      indisponible: "The operation could not be saved. Try again in a moment."
    }
  },
  types: {
    FICHE_DE_COURS: "Course sheet",
    TD: "Tutorial",
    QUIZ: "Quiz"
  }
};
