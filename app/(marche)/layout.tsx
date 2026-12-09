import { EnteteMarche, PiedMarche } from "@/components/structure/entete-marche";

/** Coque du marché public : en-tête marine, contenu, pied de page noir. */
export default function LayoutMarche({ children }: { children: React.ReactNode }) {
  return (
    <>
      <EnteteMarche />
      <main id="contenu" className="min-h-[60dvh] pb-20">{children}</main>
      <PiedMarche />
    </>
  );
}
