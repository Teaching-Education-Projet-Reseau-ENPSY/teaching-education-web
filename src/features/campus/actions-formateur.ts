"use server";
import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { ErreurAppelApi } from "@/api/erreurs";
import { creerRessource, publierRessource, supprimerRessource } from "./api-campus";
import { lireNouvelleRessource, type ErreurRessource } from "./regles";

/**
 * Actions du formateur affecté à une classe (contrat campus.yaml). L'API refuse un formateur non
 * affecté (403) : le message le dit, sans rien modifier. Un compte supprimé ou suspendu est
 * redirigé vers la fermeture de session par appelApi (d'où unstable_rethrow en premier).
 */

export type EtatAjout = { erreurs?: ErreurRessource[]; refus?: ErreurAction; ajoutee?: string } | undefined;
export type ErreurAction = "nonAffecte" | "introuvable" | "indisponible";
export type EtatAction = { refus?: ErreurAction } | undefined;

const page = (classeId: string) => `/campus/formateur/classes/${classeId}`;

function refus(e: unknown): ErreurAction {
  unstable_rethrow(e);
  if (e instanceof ErreurAppelApi && e.status === 403) return "nonAffecte";
  if (e instanceof ErreurAppelApi && e.status === 404) return "introuvable";
  return "indisponible";
}

/** Nouvelle ressource, en brouillon : les étudiants ne la voient qu'une fois publiée. */
export async function ajouterRessource(classeId: string, _etat: EtatAjout, formulaire: FormData): Promise<EtatAjout> {
  const lu = lireNouvelleRessource(formulaire);
  if ("erreurs" in lu) return { erreurs: lu.erreurs };
  try {
    await creerRessource(classeId, lu.ressource);
  } catch (e) {
    return { refus: refus(e) };
  }
  revalidatePath(page(classeId));
  return { ajoutee: lu.ressource.titre };
}

/** Publication : l'API prévient les étudiants actifs de la classe. */
export async function publier(classeId: string, ressourceId: string): Promise<EtatAction> {
  try {
    await publierRessource(classeId, ressourceId);
  } catch (e) {
    return { refus: refus(e) };
  }
  revalidatePath(page(classeId));
  return undefined;
}

export async function supprimer(classeId: string, ressourceId: string): Promise<EtatAction> {
  try {
    await supprimerRessource(classeId, ressourceId);
  } catch (e) {
    const r = refus(e);
    if (r !== "introuvable") return { refus: r }; // déjà supprimée : le résultat voulu est atteint
  }
  revalidatePath(page(classeId));
  return undefined;
}
