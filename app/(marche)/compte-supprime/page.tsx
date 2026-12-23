import type { Metadata } from "next";
import { CompteFerme } from "@/features/comptes/compte-ferme";

export const metadata: Metadata = { title: "Compte supprimé", robots: { index: false } };

/** Après une fermeture de session pour compte supprimé (403 COMPTE_SUPPRIME de l'API). */
export default function CompteSupprime() {
  return <CompteFerme motif="compte-supprime" />;
}
