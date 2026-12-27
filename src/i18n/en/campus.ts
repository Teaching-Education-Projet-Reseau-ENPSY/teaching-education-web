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
  administrateur: {
    classesTitre: "Classes",
    classesDescription: "All the institution's virtual classes. Create them, assign trainers and students, archive them at the end of the year.",
    aucuneClasse: "No class yet",
    aucuneClasseDetail: "Create the first class with the form above.",
    programmeDe: (intitule: string) => `Programme: ${intitule}`,
    creation: {
      titre: "Create a class",
      champNom: "Class name",
      champAnnee: "Academic year",
      aideAnnee: "For example 2026-2027.",
      champProgramme: "Programme (optional)",
      sansProgramme: "No programme",
      aideProgramme: "Only published programmes can be linked.",
      bouton: "Create the class",
      enCours: "Creating…",
      erreurs: {
        nom: "Enter a name of at most 255 characters.",
        anneeAcademique: "Enter the academic year, at most 50 characters.",
        programmeId: "The chosen programme is not valid."
      }
    },
    classeDescription: (annee: string) => `Year ${annee}. Assign the class's trainers and students.`,
    archivee: "Archived class: read only, no member can be added any more.",
    archiver: "Archive the class",
    confirmerArchivage: "Confirm archiving",
    questionArchivage: "Archive this class? It becomes read only for all its members. This cannot be undone.",
    archivageEnCours: "Archiving…",
    annuler: "Cancel",
    membres: "Members",
    aucunMembre: "No member yet",
    aucunMembreDetail: "Add the trainer, then the students enrolled in the programme.",
    roles: { FORMATEUR: "Trainer", ETUDIANT: "Student", TUTEUR: "Tutor" },
    ajouteLe: (date: string) => `added on ${date}`,
    ajout: {
      titre: "Add a member",
      champIdentifiant: "User identifier",
      aideIdentifiant: "The account's Yowyob identifier (for example u-1234), given by the person or by Yowyob.",
      champRole: "Role in the class",
      choisirRole: "Choose a role",
      bouton: "Add",
      enCours: "Adding…",
      ajoute: (id: string) => `${id} was added to the class.`,
      erreurs: {
        utilisateurId: "Enter the user's identifier, at most 64 characters.",
        role: "Choose the role in the class."
      }
    },
    retirer: "Remove",
    confirmerRetrait: "Confirm removal",
    questionRetrait: (id: string) => `Remove ${id} from the class? They will lose access to its resources.`,
    retraitEnCours: "Removing…",
    refus: {
      UTILISATEUR_HORS_INSTITUTION: "This user does not belong to the institution. Check the identifier.",
      ROLE_CAMPUS_INCOMPATIBLE: "This user does not have this role in the institution: a trainer must be a trainer, a student or tutor must be a student.",
      ETUDIANT_NON_INSCRIT: "This student is not enrolled in the class's programme, or their enrolment is not active.",
      MEMBRE_EXISTANT: "This user already has this role in the class.",
      CLASSE_ARCHIVEE: "The class is archived: no member can be added any more.",
      PROGRAMME_INTROUVABLE: "This programme does not exist in the institution.",
      PROGRAMME_NON_PUBLIE: "A class can only be linked to a published programme.",
      nonAdministrateur: "Only an administrator of the institution can do this.",
      introuvable: "This class no longer exists. Reload the page.",
      indisponible: "The operation could not be saved. Try again in a moment."
    }
  },
  types: {
    FICHE_DE_COURS: "Course sheet",
    TD: "Tutorial",
    QUIZ: "Quiz"
  }
};
