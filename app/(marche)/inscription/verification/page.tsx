import type { Metadata } from "next";
import { PageCompte } from "@/features/comptes/page-compte";
import { RenvoiVerification, VerificationEnvoyee } from "@/features/comptes/verification-email";
import { traductions } from "@/i18n/serveur";

export const metadata: Metadata = { title: "Vérifiez votre boîte de réception" };

/** Après l'inscription (CU01, étape 5) : le lien de vérification est parti. */
export default async function VerificationInscription({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  const { email } = await searchParams;
  const t = await traductions();
  return (
    <PageCompte titre={t.comptes.verification.titreEnvoye}>
      {email ? <VerificationEnvoyee email={email} /> : <RenvoiVerification />}
    </PageCompte>
  );
}
