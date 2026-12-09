import Link from "next/link";
import { Lock } from "lucide-react";
import { Surtitre, Vagues } from "@/components/marque/vagues";
import { traductions } from "@/i18n/serveur";

/**
 * Page d'accueil provisoire : le hero de la maquette, sans données. Les sections qui
 * présentent le catalogue arriveront avec le module catalogue (M6).
 */
export default async function Accueil() {
  const t = await traductions();
  const a = t.accueil;
  return (
    <section className="relative overflow-hidden bg-band text-white">
      <Vagues />
      <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-28">
        <Surtitre className="text-white">{a.surtitre}</Surtitre>
        <h1 className="mt-5 max-w-2xl text-4xl font-semibold leading-[1.15] sm:text-5xl">{a.titre}</h1>
        <p className="mt-6 max-w-xl text-lg text-white/85">{a.description}</p>
        <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Link href="/catalogue" className="inline-flex h-12 items-center justify-center rounded-full bg-saffron px-7 font-heading font-semibold text-on-saffron hover:bg-saffron-hover">{a.explorer}</Link>
          <Link href="/campus" className="inline-flex h-12 items-center justify-center gap-2 rounded-full px-5 font-heading font-semibold text-white hover:bg-white/10">
            <Lock className="size-4" aria-hidden /> {a.monCampus}
          </Link>
        </div>
      </div>
    </section>
  );
}
