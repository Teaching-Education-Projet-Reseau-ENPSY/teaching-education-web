"use server";
import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { ErreurAppelApi } from "@/api/erreurs";
import { demanderExport } from "./api-comptes";

export type EtatExport = { demande?: true; erreur?: "enCours" | "indisponible" } | undefined;

/**
 * « Exporter mes données » (CU02, étapes 3-4 ; contrat comptes.yaml). L'archive est produite en
 * tâche de fond par l'API : le profil affiche la demande, puis le lien quand elle est prête.
 */
export async function demanderExportDonnees(): Promise<EtatExport> {
  try {
    await demanderExport();
  } catch (e) {
    // Compte supprimé ou suspendu : appelApi redirige vers la fermeture de session.
    unstable_rethrow(e);
    return { erreur: e instanceof ErreurAppelApi && e.code === "EXPORT_EN_COURS" ? "enCours" : "indisponible" };
  }
  revalidatePath("/compte");
  return { demande: true };
}
