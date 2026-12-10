"use server";
import { cookies } from "next/headers";
import { z } from "zod";
import { appelKernelServeur } from "@/kernel/server/kernelServeur";
import { COOKIE_ACCES } from "@/session/cookies";
import { erreurChangementMotDePasse, MOT_DE_PASSE_MIN } from "./regles";

/** Actions de la page « Mon profil ». Toutes agissent sur l'utilisateur connecté (jeton du cookie). */

async function jetonCourant() {
  return (await cookies()).get(COOKIE_ACCES)?.value;
}

export type EtatMotDePasse = { statut?: "fait" | "champsManquants" | "motDePasseCourt" | "confirmationDifferente" | "identique" | "actuelIncorrect" | "refuse" | "indisponible" } | undefined;

export async function changerMotDePasse(_etat: EtatMotDePasse, f: FormData): Promise<EtatMotDePasse> {
  const actuel = String(f.get("motDePasseActuel") ?? "");
  const nouveau = String(f.get("motDePasse") ?? "");
  if (!actuel || !nouveau) return { statut: "champsManquants" };
  if (nouveau.length < MOT_DE_PASSE_MIN) return { statut: "motDePasseCourt" };
  if (nouveau !== String(f.get("confirmation") ?? "")) return { statut: "confirmationDifferente" };
  if (nouveau === actuel) return { statut: "identique" };
  const jeton = await jetonCourant();
  if (!jeton) return { statut: "indisponible" };
  try {
    await appelKernelServeur("/api/auth/change-password", { jeton, corps: { currentPassword: actuel, newPassword: nouveau }, schema: z.unknown() });
    return { statut: "fait" };
  } catch (e) {
    return { statut: erreurChangementMotDePasse(e) };
  }
}

export type EtatVerification = { statut?: "envoye" | "indisponible" } | undefined;

/** Envoie le lien de vérification à l'adresse du compte connecté. */
export async function envoyerVerification(): Promise<EtatVerification> {
  const jeton = await jetonCourant();
  if (!jeton) return { statut: "indisponible" };
  try {
    await appelKernelServeur("/api/auth/email-verification/request", { jeton, schema: z.unknown() });
    return { statut: "envoye" };
  } catch {
    return { statut: "indisponible" };
  }
}
