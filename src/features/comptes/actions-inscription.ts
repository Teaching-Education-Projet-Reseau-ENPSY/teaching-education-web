"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { appelKernelServeur, ErreurKernel } from "@/kernel/server/kernelServeur";

/*
 * CU01 (créer un compte public, vérifier l'e-mail) et réinitialisation du mot de passe (CU53, 3a).
 * Toutes les actions passent par le core AUTH du Kernel, côté serveur.
 */

const MOT_DE_PASSE_MIN = 8;
const Email = z.email();

// ---------------------------------------------------------------- Inscription (CU01)

export type ErreurInscription = "champsManquants" | "emailInvalide" | "motDePasseCourt" | "confirmationDifferente" | "politiqueRefusee" | "emailUtilise" | "refuse" | "indisponible";
export type EtatInscription = { erreur?: ErreurInscription; valeurs?: { prenom: string; nom: string; email: string } } | undefined;

/** Réponse de sign-up : non typée par le Kernel ; on n'en lit que le jeton éventuel. */
const ReponseInscription = z.object({ accessToken: z.string().optional() }).loose().nullable().optional();

export async function inscrire(_etat: EtatInscription, f: FormData): Promise<EtatInscription> {
  const valeurs = {
    prenom: String(f.get("prenom") ?? "").trim(),
    nom: String(f.get("nom") ?? "").trim(),
    email: String(f.get("email") ?? "").trim().toLowerCase()
  };
  const motDePasse = String(f.get("motDePasse") ?? "");
  const confirmation = String(f.get("confirmation") ?? "");
  const erreur = (e: ErreurInscription): EtatInscription => ({ erreur: e, valeurs });

  if (!valeurs.prenom || !valeurs.nom || !valeurs.email || !motDePasse) return erreur("champsManquants");
  if (!Email.safeParse(valeurs.email).success) return erreur("emailInvalide");
  if (motDePasse.length < MOT_DE_PASSE_MIN) return erreur("motDePasseCourt");
  if (motDePasse !== confirmation) return erreur("confirmationDifferente");
  // CU01, exception 3a : sans accord sur la politique, aucun compte n'est créé.
  if (f.get("politique") !== "oui") return erreur("politiqueRefusee");

  let reponse: z.infer<typeof ReponseInscription>;
  try {
    reponse = await appelKernelServeur("/api/auth/sign-up", {
      corps: {
        tenantId: process.env.KERNEL_TENANT_ID,
        firstName: valeurs.prenom,
        lastName: valeurs.nom,
        username: valeurs.email,
        email: valeurs.email,
        password: motDePasse,
        // Consentement daté (CU01, étape 5). À reprendre dans le module comptes de l'API (RF-CPT-03).
        onboardingData: { consentementPolitique: true, consentementLe: new Date().toISOString() }
      },
      schema: ReponseInscription
    });
  } catch (e) {
    if (!(e instanceof ErreurKernel)) return erreur("indisponible");
    if (e.status === 409 || /exist|already|déjà|utilis/i.test(`${e.code} ${e.message}`)) return erreur("emailUtilise");
    if (e.status >= 400 && e.status < 500) return erreur("refuse");
    return erreur("indisponible");
  }

  // Si le Kernel ouvre une session à l'inscription, on demande explicitement l'e-mail de
  // vérification ; sinon il l'envoie de lui-même. Un échec ici n'empêche pas la suite : la page
  // suivante permet de renvoyer le lien.
  if (reponse?.accessToken) {
    await appelKernelServeur("/api/auth/email-verification/request", { jeton: reponse.accessToken, schema: z.unknown() }).catch(() => undefined);
  }
  redirect(`/inscription/verification?email=${encodeURIComponent(valeurs.email)}`);
}

// ---------------------------------------------------------------- Vérification de l'e-mail

export type EtatRenvoi = { statut?: "renvoye" | "indisponible" | "emailInvalide" } | undefined;

/** Renvoie le lien. Réponse identique qu'un compte existe ou non (pas d'énumération des comptes). */
export async function renvoyerVerification(_etat: EtatRenvoi, f: FormData): Promise<EtatRenvoi> {
  const email = String(f.get("email") ?? "").trim().toLowerCase();
  if (!Email.safeParse(email).success) return { statut: "emailInvalide" };
  try {
    await appelKernelServeur("/api/auth/email-verification/resend", { corps: { email, principal: email }, schema: z.unknown() });
  } catch (e) {
    if (!(e instanceof ErreurKernel) || e.status >= 500) return { statut: "indisponible" };
  }
  return { statut: "renvoye" };
}

export type EtatConfirmation = { statut?: "active" | "expire" | "indisponible" } | undefined;

/** CU01, étapes 6-7 (et 6a : lien expiré). */
export async function confirmerEmail(_etat: EtatConfirmation, f: FormData): Promise<EtatConfirmation> {
  const jeton = String(f.get("token") ?? "");
  if (!jeton) return { statut: "expire" };
  try {
    await appelKernelServeur("/api/auth/email-verification/confirm", { corps: { verificationToken: jeton }, schema: z.unknown() });
    return { statut: "active" };
  } catch (e) {
    return { statut: e instanceof ErreurKernel && e.status < 500 ? "expire" : "indisponible" };
  }
}

// ---------------------------------------------------------------- Mot de passe oublié

const ReponseOubli = z.object({
  selectionToken: z.string().nullable().optional(),
  contexts: z.array(z.object({ contextId: z.string(), username: z.string().nullable().optional(), email: z.string().nullable().optional() })).nullable().optional()
});

export type CompteAReinitialiser = { contextId: string; libelle: string };
export type EtatOubli = { statut?: "envoye" | "choix" | "champManquant" | "expire" | "indisponible"; selectionToken?: string; comptes?: CompteAReinitialiser[] } | undefined;

async function emettreLien(selectionToken: string, contextId: string): Promise<EtatOubli> {
  try {
    await appelKernelServeur("/api/auth/password-reset/issue", { corps: { selectionToken, contextId }, schema: z.unknown() });
    return { statut: "envoye" };
  } catch (e) {
    return { statut: e instanceof ErreurKernel && e.status < 500 ? "expire" : "indisponible" };
  }
}

/**
 * Étape 1 : l'identifiant. Le Kernel renvoie un « contexte » par compte qui correspond (compte du
 * marché, comptes campus) : un seul → lien envoyé ; plusieurs → l'utilisateur choisit.
 * Étape 2 (si plusieurs) : le formulaire renvoie selectionToken + contextId.
 */
export async function demanderReinitialisation(_etat: EtatOubli, f: FormData): Promise<EtatOubli> {
  const selection = String(f.get("selectionToken") ?? "");
  const contexte = String(f.get("contextId") ?? "");
  if (selection && contexte) return emettreLien(selection, contexte);

  const principal = String(f.get("principal") ?? "").trim();
  if (!principal) return { statut: "champManquant" };
  let r: z.infer<typeof ReponseOubli>;
  try {
    r = await appelKernelServeur("/api/auth/forgot-password", { corps: { principal }, schema: ReponseOubli });
  } catch (e) {
    // Compte inconnu : même réponse qu'en cas de succès.
    return e instanceof ErreurKernel && e.status < 500 ? { statut: "envoye" } : { statut: "indisponible" };
  }
  const comptes = r.contexts ?? [];
  if (!r.selectionToken || comptes.length === 0) return { statut: "envoye" };
  if (comptes.length === 1) return emettreLien(r.selectionToken, comptes[0].contextId);
  return {
    statut: "choix",
    selectionToken: r.selectionToken,
    comptes: comptes.map(c => ({ contextId: c.contextId, libelle: [c.username, c.email].filter(Boolean).filter((v, i, t) => t.indexOf(v) === i).join(" · ") || c.contextId }))
  };
}

// ---------------------------------------------------------------- Nouveau mot de passe

export type EtatReinitialisation = { statut?: "fait" | "motDePasseCourt" | "confirmationDifferente" | "refuse" | "expire" | "indisponible" } | undefined;

export async function reinitialiser(_etat: EtatReinitialisation, f: FormData): Promise<EtatReinitialisation> {
  const jeton = String(f.get("token") ?? "");
  const motDePasse = String(f.get("motDePasse") ?? "");
  if (!jeton) return { statut: "expire" };
  if (motDePasse.length < MOT_DE_PASSE_MIN) return { statut: "motDePasseCourt" };
  if (motDePasse !== String(f.get("confirmation") ?? "")) return { statut: "confirmationDifferente" };
  try {
    await appelKernelServeur("/api/auth/reset-password", { corps: { resetToken: jeton, newPassword: motDePasse }, schema: z.unknown() });
    return { statut: "fait" };
  } catch (e) {
    if (!(e instanceof ErreurKernel) || e.status >= 500) return { statut: "indisponible" };
    // 400 sans mention du jeton : c'est le mot de passe qui est refusé (politique du Kernel).
    if (e.status === 400 && !/token|jeton|expir/i.test(`${e.code} ${e.message}`)) return { statut: "refuse" };
    return { statut: "expire" };
  }
}
