import type { Metadata } from "next";
import { FormulaireReinitialisation } from "@/features/comptes/mot-de-passe";
import { LienIncomplet, PageCompte } from "@/features/comptes/page-compte";
import { traductions } from "@/i18n/serveur";

export const metadata: Metadata = { title: "Nouveau mot de passe", robots: { index: false } };

/** Cible du lien de réinitialisation envoyé par le Kernel : /reinitialisation?token=… */
export default async function Reinitialisation({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const t = await traductions();
  const r = t.comptes.reinitialisation;
  return <PageCompte titre={r.titre}>{token ? <FormulaireReinitialisation jeton={token} /> : <LienIncomplet message={r.lienManquant} />}</PageCompte>;
}
