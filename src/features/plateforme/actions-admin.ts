"use server";
import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { ErreurAppelApi } from "@/api/erreurs";
import {
  fermerAccesSupport,
  leverSuspension,
  mettreAJourParametre,
  suspendreUtilisateur,
} from "./api-plateforme";

export type EtatSuspension = { erreurs?: string[]; refus?: string } | undefined;

/** Suspendre un utilisateur. */
export async function actionSuspendre(
  _precedent: EtatSuspension,
  formulaire: FormData
): Promise<EtatSuspension> {
  const utilisateurId = String(formulaire.get("utilisateurId") ?? "").trim();
  const motif = String(formulaire.get("motif") ?? "").trim();
  const erreurs: string[] = [];
  if (!utilisateurId) erreurs.push("utilisateurId");
  if (!motif) erreurs.push("motif");
  if (erreurs.length > 0) return { erreurs };
  try {
    await suspendreUtilisateur(utilisateurId, motif);
    revalidatePath("/plateforme/suspensions");
    return undefined;
  } catch (e) {
    unstable_rethrow(e);
    if (e instanceof ErreurAppelApi) return { refus: e.code };
    return { refus: "ERREUR" };
  }
}

export type EtatSimpleAdmin = { refus?: string } | undefined;

/** Lever une suspension. */
export async function actionLeverSuspension(suspensionId: string): Promise<EtatSimpleAdmin> {
  try {
    await leverSuspension(suspensionId);
    revalidatePath("/plateforme/suspensions");
    return undefined;
  } catch (e) {
    unstable_rethrow(e);
    if (e instanceof ErreurAppelApi) return { refus: e.code };
    return { refus: "ERREUR" };
  }
}

export type EtatParametre = { cle: string; erreurs?: string[]; refus?: string } | undefined;

/** Mettre à jour un paramètre. */
export async function actionMettreAJourParametre(
  _precedent: EtatParametre,
  formulaire: FormData
): Promise<EtatParametre> {
  const cle = String(formulaire.get("cle") ?? "").trim();
  const valeur = String(formulaire.get("valeur") ?? "").trim();
  const erreurs: string[] = [];
  if (!cle) erreurs.push("cle");
  if (!valeur) erreurs.push("valeur");
  if (erreurs.length > 0) return { cle, erreurs };
  try {
    await mettreAJourParametre(cle, valeur);
    revalidatePath("/plateforme/parametres");
    return undefined;
  } catch (e) {
    unstable_rethrow(e);
    if (e instanceof ErreurAppelApi) return { cle, refus: e.code };
    return { cle, refus: "ERREUR" };
  }
}

/** Fermer un accès support. */
export async function actionFermerAccesSupport(accesId: string): Promise<EtatSimpleAdmin> {
  try {
    await fermerAccesSupport(accesId);
    revalidatePath("/plateforme/support");
    return undefined;
  } catch (e) {
    unstable_rethrow(e);
    if (e instanceof ErreurAppelApi) return { refus: e.code };
    return { refus: "ERREUR" };
  }
}
