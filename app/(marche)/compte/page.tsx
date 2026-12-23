import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { KeyRound } from "lucide-react";
import { EnTetePage, Panneau, TitrePanneau } from "@/components/commun/elements";
import { StatutEmail } from "@/features/comptes/profil";
import { traductions } from "@/i18n/serveur";
import { ErreurKernel } from "@/kernel/server/kernelServeur";
import { profilCourant, type Profil } from "@/session/profil";

export const metadata: Metadata = { title: "Mon profil", robots: { index: false } };

/**
 * Profil du compte connecté (public ou campus). Le Kernel ne permet pas de modifier le nom ni le
 * prénom : l'identité est affichée en lecture seule. Mot de passe, double authentification et
 * vérification de l'e-mail se gèrent sur YowAuth (SSO Yowyob), jamais dans notre application.
 */
export default async function PageProfil() {
  let profil: Profil | null;
  try {
    profil = await profilCourant();
  } catch (e) {
    if (e instanceof ErreurKernel && e.status === 401) redirect("/connexion?suite=/compte");
    throw e;
  }
  if (!profil) redirect("/connexion?suite=/compte");

  const t = await traductions();
  const p = t.comptes.profil;
  const valeur = (v?: string | null) => v?.trim() || <span className="text-ink-2">{p.nonRenseigne}</span>;
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-10 sm:px-6">
      <EnTetePage titre={p.titre} description={p.description} />
      <Panneau aria-labelledby="titre-identite">
        <TitrePanneau id="titre-identite">{p.identite}</TitrePanneau>
        <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
          <div><dt className="text-sm text-ink-2">{p.prenom}</dt><dd className="font-medium">{valeur(profil.firstName)}</dd></div>
          <div><dt className="text-sm text-ink-2">{p.nom}</dt><dd className="font-medium">{valeur(profil.lastName)}</dd></div>
          <div className="sm:col-span-2">
            <dt className="text-sm text-ink-2">{p.email}</dt>
            <dd className="space-y-2">
              <p className="font-medium">{valeur(profil.email)}</p>
              {profil.email && <StatutEmail verifie={profil.emailVerified === true} p={p} />}
            </dd>
          </div>
          {profil.username && profil.username !== profil.email && (
            <div><dt className="text-sm text-ink-2">{p.identifiant}</dt><dd className="font-medium">{profil.username}</dd></div>
          )}
        </dl>
      </Panneau>
      <Panneau aria-labelledby="titre-securite">
        <TitrePanneau id="titre-securite">{p.securite}</TitrePanneau>
        <p className="flex gap-3 text-sm text-ink-2"><KeyRound className="mt-0.5 size-5 shrink-0 text-indigo" aria-hidden /> {p.securiteYowauth}</p>
      </Panneau>
    </div>
  );
}
