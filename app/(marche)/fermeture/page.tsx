import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { RedirectionFermeture } from "@/features/comptes/redirection-fermeture";
import { cheminSortie, motifSur } from "@/session/fermeture";

export const metadata: Metadata = { title: "Fermeture de la session", robots: { index: false } };

/**
 * Page de passage (voir cheminFermeture dans session/fermeture.ts) : cible des redirections de
 * appelApi et des Server Actions quand l'API refuse un compte supprimé ou suspendu. Elle ne ferme
 * rien elle-même : /api/auth/sortie revérifie le motif auprès de l'API.
 */
export default async function Fermeture({ searchParams }: { searchParams: Promise<{ motif?: string }> }) {
  const motif = motifSur((await searchParams).motif);
  if (!motif) redirect("/");
  return <RedirectionFermeture cible={cheminSortie(motif)} />;
}
