"use server";
import { redirect, unstable_rethrow } from "next/navigation";
import { cheminFermeture } from "@/session/fermeture";
import { CONFIRMATION_SUPPRESSION, supprimerCompte } from "./api-comptes";
import { confirmationSuppressionValide } from "./regles";

export type EtatSuppression = { erreur?: "confirmation" | "indisponible" } | undefined;

/**
 * « Supprimer mon compte » (CU02, 3a ; contrat comptes.yaml). Sans la confirmation saisie, rien
 * n'est envoyé (3b). Suppression effectuée : la session est fermée (/fermeture puis /api/auth/sortie), qui
 * vérifie auprès de l'API que le compte est bien supprimé. Différée (versement en cours, 3a1) :
 * retour au profil, qui affiche la demande en attente.
 */
export async function demanderSuppression(_etat: EtatSuppression, formulaire: FormData): Promise<EtatSuppression> {
  if (!confirmationSuppressionValide(formulaire.get("confirmation"), CONFIRMATION_SUPPRESSION)) return { erreur: "confirmation" };
  let etat;
  try {
    etat = (await supprimerCompte()).etat;
  } catch (e) {
    // Compte déjà supprimé ou suspendu : appelApi redirige vers la fermeture de session.
    unstable_rethrow(e);
    return { erreur: "indisponible" };
  }
  redirect(etat === "EFFECTUEE" ? cheminFermeture("compte-supprime") : "/compte");
}
