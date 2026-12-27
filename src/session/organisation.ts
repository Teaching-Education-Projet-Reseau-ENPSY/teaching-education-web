import { cookies } from "next/headers";
import { unstable_rethrow } from "next/navigation";
import { institution } from "@/features/comptes/api-institutions";
import { listWorkContexts, switchWorkContext } from "@/kernel/server/yowauth-sso";
import { COOKIE_ACCES, COOKIE_RENOUVELLEMENT, COOKIE_TENANT, optionsCookie } from "./cookies";
import { jetonsSso } from "./jetons";
import { choixDuContexte, configSso, contexteDeLInstitution } from "./sso";

/**
 * Résultat de l'alignement de la session sur l'organisation Kernel d'un campus :
 *   change     : nouveaux jetons posés dans les cookies (switch-context) ;
 *   inchange   : la session est déjà dans cette organisation ;
 *   mfa        : le Kernel demande un second facteur, à prouver sur YowAuth (prompt=select_account) ;
 *   impossible : organisation introuvable, non abonnée à l'application, ou Kernel injoignable.
 */
export type Alignement = "change" | "inchange" | "mfa" | "impossible";

/**
 * Changer de campus doit donner de nouveaux jetons (guide SSO) : le Kernel lit l'organisation dans
 * le jeton signé, pas dans un en-tête. Notre API, elle, contrôle l'appartenance avec
 * X-Institution-Id : en cas d'échec ici, le campus reste utilisable, seuls les appels au Kernel
 * gardent l'ancienne organisation. À appeler depuis une Server Action (pose des cookies).
 */
export async function alignerOrganisation(institutionId: string): Promise<Alignement> {
  const magasin = await cookies();
  const acces = magasin.get(COOKIE_ACCES)?.value;
  if (!acces) return "impossible";
  try {
    // Tenant de la session (venu de YowAuth), à défaut celui de l'application : sans lui, TENANT_REQUIRED.
    const config = { ...configSso(), tenantId: magasin.get(COOKIE_TENANT)?.value || process.env.KERNEL_TENANT_ID || undefined };
    const [cible, contextes] = await Promise.all([institution(institutionId), listWorkContexts(config, acces)]);
    const contexte = contexteDeLInstitution(contextes, cible);
    if (!contexte) return "impossible";
    if (contexte.current) return "inchange";
    const session = await switchWorkContext(config, acces, choixDuContexte(contexte));
    if (session.mfaRequired) return "mfa";
    const jetons = jetonsSso({ ...session, userId: "" });
    magasin.set(COOKIE_ACCES, jetons.acces, optionsCookie(jetons.accesExpireDans));
    if (jetons.renouvellement) magasin.set(COOKIE_RENOUVELLEMENT, jetons.renouvellement, optionsCookie(jetons.renouvellementExpireDans));
    else magasin.delete(COOKIE_RENOUVELLEMENT);
    magasin.set(COOKIE_TENANT, session.tenantId, optionsCookie(jetons.renouvellementExpireDans));
    return "change";
  } catch (e) {
    // Compte supprimé ou suspendu (appelApi) : la redirection de fermeture passe.
    unstable_rethrow(e);
    console.warn("Changement d'organisation Kernel impossible :", e instanceof Error ? e.message : e);
    return "impossible";
  }
}
