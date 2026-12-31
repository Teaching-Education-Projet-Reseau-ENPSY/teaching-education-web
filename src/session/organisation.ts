import { cookies } from "next/headers";
import { unstable_rethrow } from "next/navigation";
import { institution } from "@/features/comptes/api-institutions";
import { listWorkContexts, switchWorkContext, type SsoTokens } from "@/kernel/server/yowauth-sso";
import { COOKIE_ACCES, COOKIE_RENOUVELLEMENT, COOKIE_TENANT, optionsCookie } from "./cookies";
import { deconnexionKernel, jetonsSso } from "./jetons";
import { choixDuContexte, configSso, contexteDeLInstitution, organisationReliee } from "./sso";

/**
 * Résultat du passage de la session dans l'organisation Kernel d'un campus :
 *   change     : nouveaux jetons (switch-context), l'ancien jeton de renouvellement est révoqué ;
 *   inchange   : la session est déjà dans cette organisation ;
 *   mfa        : le Kernel demande un second facteur, à prouver sur YowAuth (prompt=select_account) ;
 *   nonRelie   : l'institution n'a pas encore d'organisation Kernel : aucun appel au Kernel, la
 *                session reste telle quelle (le campus l'affiche) ;
 *   impossible : organisation introuvable, non abonnée à l'application, ou Kernel injoignable.
 */
export type Changement =
  | { etat: "change"; session: Omit<SsoTokens, "userId"> }
  | { etat: "inchange" | "mfa" | "nonRelie" | "impossible" };

/** Session en cours : jeton d'accès, jeton de renouvellement et tenant. */
export type SessionCourante = { acces: string; renouvellement: string | null; tenant: string | null };

/**
 * Changer de campus doit donner de nouveaux jetons (guide SSO) : le Kernel lit l'organisation dans
 * le jeton signé, pas dans un en-tête. Notre API, elle, contrôle l'appartenance avec
 * X-Institution-Id : en cas d'échec ici, le campus reste utilisable, seuls les appels au Kernel
 * gardent l'ancienne organisation. Ne pose aucun cookie : à l'appelant de le faire.
 */
export async function changementOrganisation(institutionId: string, courante: SessionCourante): Promise<Changement> {
  try {
    // Tenant de la session (venu de YowAuth), à défaut celui de l'application : sans lui, TENANT_REQUIRED.
    const config = { ...configSso(), tenantId: courante.tenant || process.env.KERNEL_TENANT_ID || undefined };
    const cible = await institution(institutionId, courante.acces);
    if (!organisationReliee(cible)) return { etat: "nonRelie" };
    const contexte = contexteDeLInstitution(await listWorkContexts(config, courante.acces), cible);
    if (!contexte) return { etat: "impossible" };
    if (contexte.current) return { etat: "inchange" };
    const session = await switchWorkContext(config, courante.acces, choixDuContexte(contexte));
    if (session.mfaRequired) return { etat: "mfa" };
    // L'ancienne session ne sert plus : son jeton de renouvellement est révoqué (best effort).
    if (courante.renouvellement && courante.renouvellement !== session.refreshToken) {
      await deconnexionKernel(courante.acces, courante.renouvellement, courante.tenant ?? undefined);
    }
    const { accessToken, expiresIn, refreshToken, refreshExpiresIn, tenantId, organizationId, agencyId } = session;
    return { etat: "change", session: { accessToken, expiresIn, refreshToken, refreshExpiresIn, tenantId, organizationId, agencyId } };
  } catch (e) {
    // Compte supprimé ou suspendu (appelApi) : la redirection de fermeture passe.
    unstable_rethrow(e);
    console.warn("Changement d'organisation Kernel impossible :", e instanceof Error ? e.message : e);
    return { etat: "impossible" };
  }
}

/** Depuis une Server Action : change d'organisation et pose les nouveaux cookies de session. */
export async function alignerOrganisation(institutionId: string): Promise<Changement["etat"]> {
  const magasin = await cookies();
  const acces = magasin.get(COOKIE_ACCES)?.value;
  if (!acces) return "impossible";
  const resultat = await changementOrganisation(institutionId, {
    acces,
    renouvellement: magasin.get(COOKIE_RENOUVELLEMENT)?.value ?? null,
    tenant: magasin.get(COOKIE_TENANT)?.value ?? null
  });
  if (resultat.etat === "change") {
    const jetons = jetonsSso({ ...resultat.session, userId: "" });
    magasin.set(COOKIE_ACCES, jetons.acces, optionsCookie(jetons.accesExpireDans));
    if (jetons.renouvellement) magasin.set(COOKIE_RENOUVELLEMENT, jetons.renouvellement, optionsCookie(jetons.renouvellementExpireDans));
    else magasin.delete(COOKIE_RENOUVELLEMENT);
    magasin.set(COOKIE_TENANT, resultat.session.tenantId, optionsCookie(jetons.renouvellementExpireDans));
  }
  return resultat.etat;
}
