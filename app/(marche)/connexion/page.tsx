import type { Metadata } from "next";
import { FormulaireConnexion } from "@/features/comptes/formulaire-connexion";

export const metadata: Metadata = { title: "Se connecter" };

/** CU53. `?suite=/campus/notes` : page où revenir après la connexion (posé par le proxy). */
export default async function Connexion({ searchParams }: { searchParams: Promise<{ suite?: string; espace?: string }> }) {
  const { suite, espace } = await searchParams;
  const versCampus = espace === "campus" || (suite?.startsWith("/campus") ?? false) || (suite?.startsWith("/institution") ?? false);
  return <FormulaireConnexion suite={suite} espaceInitial={versCampus ? "campus" : "public"} />;
}
