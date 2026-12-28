import { EnteteMarche, PiedMarche } from "@/components/structure/entete-marche";
import { MenuCompte } from "@/features/comptes/menu-compte";
import { ClocheNotifications } from "@/features/plateforme/composants-notifications";
import { identiteCourante } from "@/session/serveur";

/** Coque du marché public : en-tête marine, contenu, pied de page noir. */
export default async function LayoutMarche({ children }: { children: React.ReactNode }) {
  const identite = await identiteCourante();
  return (
    <>
      <EnteteMarche
        compte={identite ? <MenuCompte identite={identite} /> : undefined}
        cloche={identite ? <ClocheNotifications /> : undefined}
      />
      <main id="contenu" className="min-h-[60dvh] pb-20">{children}</main>
      <PiedMarche />
    </>
  );
}
