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
  formateur: {
    classesTitre: "Classes enseignées",
    classesDescription: "Les classes virtuelles où votre institution vous a affecté comme formateur.",
    aucuneClasse: "Aucune classe affectée",
    aucuneClasseDetail: "L'administrateur de votre institution vous affectera à vos classes : elles apparaîtront ici.",
    classeDescription: (annee: string) => `Année ${annee}. Préparez vos ressources en brouillon, puis publiez-les pour vos étudiants.`,
    membres: (formateurs: number, etudiants: number) =>
      `${etudiants} étudiant${etudiants > 1 ? "s" : ""}, ${formateurs} formateur${formateurs > 1 ? "s" : ""}`,
    archivee: "Classe archivée : consultation seule, plus aucune ressource ne peut y être ajoutée ni publiée.",
    nonAffecte: "Vous n'êtes pas affecté à cette classe",
    nonAffecteDetail: "Seuls les formateurs affectés par l'administrateur peuvent gérer ses ressources.",
    ressources: "Ressources",
    aucuneRessource: "Aucune ressource pour l'instant",
    aucuneRessourceDetail: "Ajoutez une fiche de cours, un TD ou un quiz : il restera en brouillon jusqu'à sa publication.",
    etats: { BROUILLON: "Brouillon", PUBLIEE: "Publiée", ARCHIVEE: "Archivée" },
    creeeLe: (date: string) => `créée le ${date}`,
    ajout: {
      titre: "Ajouter une ressource",
      champTitre: "Titre",
      champType: "Type",
      choisirType: "Choisir un type",
      champEcheance: "Date limite (facultatif)",
      aideEcheance: "Pour un TD ou un quiz : affichée aux étudiants.",
      fichier: "Le fichier joint arrivera avec le dépôt de fichiers. Pour l'instant, la ressource n'a qu'un titre, un type et une date limite.",
      bouton: "Ajouter en brouillon",
      enCours: "Ajout…",
      ajoutee: (titre: string) => `« ${titre} » est ajoutée en brouillon. Publiez-la pour que vos étudiants la voient.`,
      erreurs: {
        titre: "Indiquez un titre de 255 caractères au plus.",
        type: "Choisissez le type de la ressource.",
        echeance: "La date limite n'est pas une date valide."
      }
    },
    publier: "Publier",
    publication: "Publication…",
    supprimer: "Supprimer",
    confirmerSuppression: "Confirmer la suppression",
    annuler: "Annuler",
    suppressionEnCours: "Suppression…",
    questionSuppression: (titre: string) => `Supprimer « ${titre} » ? Les étudiants ne la verront plus.`,
    refus: {
      nonAffecte: "Vous n'êtes plus affecté à cette classe : rien n'a été modifié.",
      introuvable: "Cette ressource n'existe plus. Rechargez la page.",
      indisponible: "L'opération n'a pas pu être enregistrée. Réessayez dans un instant."
    }
  },
  administrateur: {
    classesTitre: "Classes",
    classesDescription: "Toutes les classes virtuelles de l'institution. Créez-les, affectez-y formateurs et étudiants, archivez-les en fin d'année.",
    aucuneClasse: "Aucune classe pour l'instant",
    aucuneClasseDetail: "Créez la première classe avec le formulaire ci-dessus.",
    programmeDe: (intitule: string) => `Programme : ${intitule}`,
    creation: {
      titre: "Créer une classe",
      champNom: "Nom de la classe",
      champAnnee: "Année académique",
      aideAnnee: "Par exemple 2026-2027.",
      champProgramme: "Programme (facultatif)",
      sansProgramme: "Aucun programme",
      aideProgramme: "Seuls les programmes publiés peuvent être rattachés.",
      bouton: "Créer la classe",
      enCours: "Création…",
      erreurs: {
        nom: "Indiquez un nom de 255 caractères au plus.",
        anneeAcademique: "Indiquez l'année académique, 50 caractères au plus.",
        programmeId: "Le programme choisi n'est pas valide."
      }
    },
    classeDescription: (annee: string) => `Année ${annee}. Affectez les formateurs et les étudiants de la classe.`,
    archivee: "Classe archivée : consultation seule, plus aucun membre ne peut y être ajouté.",
    archiver: "Archiver la classe",
    confirmerArchivage: "Confirmer l'archivage",
    questionArchivage: "Archiver cette classe ? Elle passera en consultation seule pour tous ses membres. Ce choix est définitif.",
    archivageEnCours: "Archivage…",
    annuler: "Annuler",
    membres: "Membres",
    aucunMembre: "Aucun membre pour l'instant",
    aucunMembreDetail: "Ajoutez le formateur, puis les étudiants inscrits au programme.",
    roles: { FORMATEUR: "Formateur", ETUDIANT: "Étudiant", TUTEUR: "Tuteur" },
    ajouteLe: (date: string) => `ajouté le ${date}`,
    ajout: {
      titre: "Ajouter un membre",
      champIdentifiant: "Identifiant de l'utilisateur",
      aideIdentifiant: "L'identifiant Yowyob du compte (par exemple u-1234), communiqué par la personne ou par Yowyob.",
      champRole: "Rôle dans la classe",
      choisirRole: "Choisir un rôle",
      bouton: "Ajouter",
      enCours: "Ajout…",
      ajoute: (id: string) => `${id} est ajouté à la classe.`,
      erreurs: {
        utilisateurId: "Indiquez l'identifiant de l'utilisateur, 64 caractères au plus.",
        role: "Choisissez le rôle dans la classe."
      }
    },
    retirer: "Retirer",
    confirmerRetrait: "Confirmer le retrait",
    questionRetrait: (id: string) => `Retirer ${id} de la classe ? Il n'aura plus accès à ses ressources.`,
    retraitEnCours: "Retrait…",
    refus: {
      UTILISATEUR_HORS_INSTITUTION: "Cet utilisateur n'appartient pas à l'institution. Vérifiez l'identifiant.",
      ROLE_CAMPUS_INCOMPATIBLE: "Cet utilisateur n'a pas ce rôle dans l'institution : un formateur doit être formateur, un étudiant ou un tuteur doit être étudiant.",
      ETUDIANT_NON_INSCRIT: "Cet étudiant n'est pas inscrit au programme de la classe, ou son inscription n'est pas active.",
      MEMBRE_EXISTANT: "Cet utilisateur a déjà ce rôle dans la classe.",
      CLASSE_ARCHIVEE: "La classe est archivée : plus aucun membre ne peut y être ajouté.",
      PROGRAMME_INTROUVABLE: "Ce programme n'existe pas dans l'institution.",
      PROGRAMME_NON_PUBLIE: "Une classe ne peut être rattachée qu'à un programme publié.",
      nonAdministrateur: "Seul un administrateur de l'institution peut faire cette opération.",
      introuvable: "Cette classe n'existe plus. Rechargez la page.",
      indisponible: "L'opération n'a pas pu être enregistrée. Réessayez dans un instant."
    }
  },
  types: {
    FICHE_DE_COURS: "Fiche de cours",
    TD: "TD",
    QUIZ: "Quiz"
  }
};
