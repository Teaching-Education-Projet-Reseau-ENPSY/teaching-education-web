import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen } from "lucide-react";
import { EnTetePage, EtatVide, Etapes, Montant, Panneau, TitrePanneau } from "@/components/commun/elements";
import { BadgeCertifiante, BadgeInstitutionVerifiee, BadgeRecommandee, Etat, Pastille } from "@/components/commun/statut";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const metadata: Metadata = { title: "Socle de l'interface", robots: { index: false } };

/**
 * Vitrine du socle (M2) pour l'équipe : les composants communs à réutiliser dans chaque module.
 * Page de développement, non liée depuis la navigation.
 */
export default function Socle() {
  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6">
      <EnTetePage
        titre="Socle de l'interface"
        description={<>Composants communs à réutiliser. Le guide est dans <code>docs/SOCLE.md</code> ; la coque du campus est visible sur <Link className="text-indigo underline" href="/socle-campus">/socle-campus</Link>.</>}
      />
      <Panneau>
        <TitrePanneau>Boutons et champs</TitrePanneau>
        <div className="flex flex-wrap items-center gap-3">
          <Button>Action principale</Button>
          <Button variant="outline">Secondaire</Button>
          <Button variant="ghost">Discrète</Button>
          <Button variant="destructive">Destructive</Button>
          <Badge>Badge</Badge>
        </div>
        <label className="mt-4 block max-w-sm space-y-1 text-sm font-semibold">E-mail<Input type="email" className="h-11" placeholder="nom@exemple.cm" /></label>
      </Panneau>
      <Panneau>
        <TitrePanneau>États et badges</TitrePanneau>
        <div className="flex flex-wrap gap-2">
          {["BROUILLON", "EN_REVUE", "PUBLIE", "REFUSE", "EN_ATTENTE", "VERIFIEE", "SUSPENDUE", "REVOQUEE"].map(e => <Etat key={e} etat={e} />)}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <BadgeInstitutionVerifiee nom="ISL" />
          <BadgeCertifiante par="ISL" />
          <BadgeRecommandee par="ENSPY" />
          <Pastille ton="indigo">Pastille</Pastille>
        </div>
      </Panneau>
      <Panneau>
        <TitrePanneau>Montants et étapes</TitrePanneau>
        <p className="text-2xl"><Montant valeur={12500} /> <Montant valeur={15000} barre className="text-base text-ink-2" /></p>
        <div className="mt-4"><Etapes etapes={["Panier", "Paiement", "Reçu"]} courante={1} /></div>
      </Panneau>
      <EtatVide icone={BookOpen} titre="Aucune classe pour l'instant">Un état vide dit ce qui manque et quoi faire.</EtatVide>
    </div>
  );
}
