import type { Metadata } from "next";
import { FormulaireOubli } from "@/features/comptes/mot-de-passe";
import { PageCompte } from "@/features/comptes/page-compte";
import { traductions } from "@/i18n/serveur";

export const metadata: Metadata = { title: "Mot de passe oublié" };

export default async function MotDePasseOublie() {
  const t = await traductions();
  const o = t.comptes.motDePasseOublie;
  return <PageCompte titre={o.titre} description={o.description}><FormulaireOubli /></PageCompte>;
}
