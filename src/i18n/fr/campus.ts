export const campus = {
  accueil: {
    titre: "Mon campus",
    description: "Vos classes et leurs ressources. Devoirs et notes arrivent avec le module d'évaluation.",
    mesClasses: "Mes classes",
    toutesLesClasses: "Toutes mes classes"
  },
  classes: {
    titre: "Mes classes",
    description: "Les classes virtuelles auxquelles votre institution vous a inscrit.",
    annee: (annee: string) => `Année ${annee}`,
    archivees: "Classes archivées",
    consultationSeule: "consultation seule",
    aucune: "Aucune classe pour l'instant",
    aucuneDetail: "Votre institution vous ajoutera à vos classes : elles apparaîtront ici."
  },
  classe: {
    filAriane: "Fil d'Ariane",
    description: (annee: string) => `Année ${annee}. Ressources publiées par vos formateurs, les plus récentes d'abord.`,
    archivee: "Classe archivée : consultation seule.",
    aucune: "Aucune ressource pour l'instant",
    aucuneDetail: "Vous serez prévenu dès qu'un formateur publiera une fiche, un TD ou un quiz.",
    version: (n: number) => `version ${n}`,
    publieeLe: (date: string) => `publiée le ${date}`,
    aRendre: (date: string) => `À faire avant le ${date}`,
    fichierBientot: "Ouverture du fichier bientôt disponible",
    plusMembre: "Vous ne faites plus partie de cette classe",
    plusMembreDetail: "Votre institution vous en a retiré. Ses ressources ne vous sont plus accessibles."
  },
  types: {
    FICHE_DE_COURS: "Fiche de cours",
    TD: "TD",
    QUIZ: "Quiz"
  }
};
