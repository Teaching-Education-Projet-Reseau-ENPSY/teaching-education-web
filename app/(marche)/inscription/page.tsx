import type { Metadata } from "next";
import { FormulaireInscription } from "@/features/comptes/formulaire-inscription";

export const metadata: Metadata = { title: "Créer un compte" };

/** CU01 : créer un compte public. */
export default function Inscription() {
  return <FormulaireInscription />;
}
