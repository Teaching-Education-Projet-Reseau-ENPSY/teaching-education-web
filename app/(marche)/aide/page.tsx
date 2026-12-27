import type { Metadata } from "next";
import Link from "next/link";
import { EnTetePage, Panneau, TitrePanneau } from "@/components/commun/elements";
import { traductions } from "@/i18n/serveur";

export const metadata: Metadata = { title: "Aide" };

/**
 * Aide sur le compte, publique. Elle dit en particulier que la suppression est définitive : le
 * compte Yowyob d'un compte supprimé reste refusé (CompteSupprimeFilter), il faut en créer un autre.
 */
export default async function PageAide() {
  const a = (await traductions()).comptes.aide;
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-10 sm:px-6">
      <EnTetePage titre={a.titre} description={a.description} />
      {a.sections.map((s, i) => (
        <Panneau key={s.titre} aria-labelledby={`aide-${i}`}>
          <TitrePanneau id={`aide-${i}`}>{s.titre}</TitrePanneau>
          <div className="space-y-2 text-sm text-ink-2">{s.texte.map(p => <p key={p}>{p}</p>)}</div>
        </Panneau>
      ))}
      <p><Link href="/compte" className="font-semibold text-indigo hover:underline">{a.profil}</Link></p>
    </div>
  );
}
