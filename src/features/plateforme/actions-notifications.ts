"use server";
import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { ErreurAppelApi } from "@/api/erreurs";
import { marquerLue, mettreAJourPreference } from "./api-plateforme";

export type EtatSimpleNotif = { refus?: string } | undefined;

/** Marquer une notification comme lue depuis une Server Action. */
export async function actionMarquerLue(notificationId: string): Promise<EtatSimpleNotif> {
  try {
    await marquerLue(notificationId);
    revalidatePath("/notifications");
    return undefined;
  } catch (e) {
    unstable_rethrow(e);
    if (e instanceof ErreurAppelApi) return { refus: e.code };
    return { refus: "ERREUR" };
  }
}

export type EtatPreference = { modele: string; emailActif: boolean; refus?: string } | undefined;

/** Basculer l'e-mail pour un modèle de notification. */
export async function actionMettreAJourPreference(
  _precedent: EtatPreference,
  formulaire: FormData
): Promise<EtatPreference> {
  const modele = String(formulaire.get("modele") ?? "");
  const emailActif = formulaire.get("emailActif") === "true";
  try {
    await mettreAJourPreference(modele, emailActif);
    revalidatePath("/notifications/preferences");
    return { modele, emailActif };
  } catch (e) {
    unstable_rethrow(e);
    if (e instanceof ErreurAppelApi) return { modele, emailActif, refus: e.code };
    return { modele, emailActif, refus: "ERREUR" };
  }
}
