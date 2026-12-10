import type { Metadata } from "next";
import { LienIncomplet, PageCompte } from "@/features/comptes/page-compte";
import { ConfirmationEmail } from "@/features/comptes/verification-email";
import { traductions } from "@/i18n/serveur";

export const metadata: Metadata = { title: "Activer votre compte", robots: { index: false } };

/**
 * Cible du lien de vérification envoyé par le Kernel : /verification-email?token=…
 * La confirmation demande un clic : un antivirus de messagerie qui ouvre le lien ne la consomme pas.
 */
export default async function VerificationEmail({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const t = await traductions();
  const v = t.comptes.verification;
  return (
    <PageCompte titre={v.titreConfirmer}>
      {token ? <ConfirmationEmail jeton={token} /> : <LienIncomplet message={v.lienManquant} />}
    </PageCompte>
  );
}
