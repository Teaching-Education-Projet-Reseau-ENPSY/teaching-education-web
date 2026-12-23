import { LogIn } from "lucide-react";
import { Panneau } from "@/components/commun/elements";
import { buttonVariants } from "@/components/ui/button";
import { traductions } from "@/i18n/serveur";
import { cn } from "@/lib/utils";
import type { ErreurSso } from "@/session/sso";

/** Adresse de départ vers YowAuth, avec la page où revenir. */
function depart(suite: string | null, prompt?: "create") {
  const p = new URLSearchParams();
  if (prompt) p.set("prompt", prompt);
  if (suite) p.set("suite", suite);
  const q = p.toString();
  return `/api/auth/sso/start${q ? `?${q}` : ""}`;
}

/**
 * CU53 et CU01 : la connexion et la création de compte se font sur YowAuth, le portail de
 * connexion de Yowyob (mot de passe, double authentification, vérification de l'e-mail, choix de
 * l'organisation). Comptes publics et comptes campus passent par le même bouton.
 */
export async function ConnexionSso({ suite, erreur }: { suite: string | null; erreur: ErreurSso | null }) {
  const t = await traductions();
  const c = t.comptes.connexion;
  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <h1 className="text-3xl font-semibold">{c.titre}</h1>
      <p className="mt-2 text-ink-2">{c.description}</p>
      <Panneau className="mt-6 space-y-5">
        {erreur && <p role="alert" className="text-sm text-hibiscus">{c.erreurs[erreur]}</p>}
        {/* <a> et non <Link> : ces adresses sont des routes serveur qui redirigent vers YowAuth. */}
        <a href={depart(suite)} className={cn(buttonVariants(), "h-11 w-full gap-2 text-base")}>
          <LogIn aria-hidden /> {c.seConnecter}
        </a>
        <p className="text-center text-sm text-ink-2">
          {c.pasDeCompte}{" "}
          <a href={depart(suite, "create")} className="font-semibold text-indigo underline-offset-4 hover:underline">{c.creerCompte}</a>
        </p>
        <p className="border-t border-line pt-4 text-xs text-ink-2">{c.aideYowauth}</p>
      </Panneau>
    </div>
  );
}
