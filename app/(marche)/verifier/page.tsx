import type { Metadata } from "next";
import { EnTetePage, Panneau } from "@/components/commun/elements";
import { FormulaireVerification } from "@/features/certification/verification";
import { traductions } from "@/i18n/serveur";

export const metadata: Metadata = { title: "Vérifier un document" };

/** CU40 : vérifier une attestation ou un certificat par son code, sans compte. */
export default async function Verifier() {
  const v = (await traductions()).verification;
  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 pt-10 sm:px-6">
      <EnTetePage titre={v.titre} description={v.description} />
      <Panneau><FormulaireVerification /></Panneau>
    </div>
  );
}
