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
  types: {
    FICHE_DE_COURS: "Course sheet",
    TD: "Tutorial",
    QUIZ: "Quiz"
  }
};
