import Link from "next/link";
import { traductions } from "@/i18n/serveur";

export default async function Introuvable() {
  const t = await traductions();
  return (
    <main id="contenu" className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-6">
      <h1 className="text-3xl font-semibold">{t.commun.pageIntrouvable}</h1>
      <Link href="/" className="mt-6 font-semibold text-indigo underline underline-offset-4">{t.commun.retourAccueil}</Link>
    </main>
  );
}
