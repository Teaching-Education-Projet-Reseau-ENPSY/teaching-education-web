import type { Metadata } from "next";
import { FormulaireVerification } from "@/features/certification/verification";
import { traductions } from "@/i18n/serveur";

export const metadata: Metadata = { title: "Vérifier un document" };

/** CU40 : vérifier une attestation ou un certificat par son code, sans compte. */
export default async function Verifier() {
  const v = (await traductions()).verification;
  return (
    <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
      <h1 className="text-3xl font-semibold sm:text-4xl">{v.titre}</h1>
      <p className="mt-3 mb-8 text-lg text-ink-2">{v.description}</p>
      <FormulaireVerification />
    </div>
  );
}
