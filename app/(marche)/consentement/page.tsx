import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { Panneau } from "@/components/commun/elements";
import { Button } from "@/components/ui/button";
import { accepterPolitique, deconnecter } from "@/features/comptes/actions";
import { lireCompte } from "@/features/comptes/api-comptes";
import { PageCompte } from "@/features/comptes/page-compte";
import { suiteSure } from "@/features/comptes/regles";
import { traductions } from "@/i18n/serveur";

export const metadata: Metadata = { title: "Politique de confidentialité", robots: { index: false } };

/** Consentement à la politique en vigueur, quand GET /api/comptes/moi renvoie consentementRequis. */
export default async function Consentement({ searchParams }: { searchParams: Promise<{ suite?: string; erreur?: string }> }) {
  const { suite: brute, erreur } = await searchParams;
  const suite = suiteSure(brute);
  const compte = await lireCompte();
  if (!compte.consentementRequis) redirect(suite ?? "/");
  const t = await traductions();
  const c = t.comptes.consentement;
  return (
    <PageCompte titre={c.titre} description={c.description(compte.politiqueEnVigueur.version)}>
      <Panneau className="mt-6">
        <ShieldCheck className="size-8 text-indigo" aria-hidden />
        <ul className="mt-3 list-disc space-y-2 pl-5">{c.resume.map(l => <li key={l}>{l}</li>)}</ul>
        {erreur && <p role="alert" className="mt-4 text-sm text-hibiscus">{c.erreur}</p>}
        <div className="mt-6 flex flex-wrap gap-3">
          <form action={accepterPolitique}>
            <input type="hidden" name="version" value={compte.politiqueEnVigueur.version} />
            {suite && <input type="hidden" name="suite" value={suite} />}
            <Button type="submit" className="h-11 px-6">{c.accepter}</Button>
          </form>
          <form action={deconnecter}>
            <Button type="submit" variant="outline" className="h-11 px-6">{c.refuser}</Button>
          </form>
        </div>
      </Panneau>
    </PageCompte>
  );
}
