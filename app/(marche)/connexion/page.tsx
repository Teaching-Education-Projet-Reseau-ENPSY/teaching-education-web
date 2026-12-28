import type { Metadata } from "next";
import { ConnexionSso } from "@/features/comptes/connexion-sso";
import { suiteSure } from "@/features/comptes/regles";
import { erreurSsoSure } from "@/session/sso";

export const metadata: Metadata = { title: "Se connecter" };

/**
 * CU53. `?suite=/campus/notes` : page où revenir après la connexion (posé par le proxy).
 * `?erreur=…` : retour de YowAuth qui n'a pas abouti (route /auth/callback).
 */
export default async function Connexion({ searchParams }: { searchParams: Promise<{ suite?: string; erreur?: string }> }) {
  const { suite, erreur } = await searchParams;
  return <ConnexionSso suite={suiteSure(suite)} erreur={erreurSsoSure(erreur)} />;
}
