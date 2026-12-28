"use client";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useTraduction } from "@/i18n/client";
import {
  actionFermerAccesSupport,
  actionLeverSuspension,
  actionMettreAJourParametre,
  actionSuspendre,
  type EtatParametre,
  type EtatSimpleAdmin,
  type EtatSuspension,
} from "./actions-admin";
import type { AccesSupport, Parametre, Suspension } from "./types-plateforme";

// ------------------------------------------------------------------ Formulaire de suspension

export function FormulaireSuspension() {
  const { t } = useTraduction();
  const a = t.plateforme.admin;
  const [etat, action, enCours] = useActionState<EtatSuspension, FormData>(
    actionSuspendre,
    undefined
  );
  const champInvalide = (n: string) =>
    etat?.erreurs?.includes(n) ? (true as const) : undefined;

  return (
    <form action={action} className="space-y-4" noValidate>
      <h2 className="font-heading text-lg font-semibold">{a.suspension.titre}</h2>
      <label className="block space-y-1 text-sm font-semibold">
        {a.suspension.champId}
        <Input
          name="utilisateurId"
          required
          maxLength={64}
          className="mt-1 h-11"
          aria-invalid={champInvalide("utilisateurId")}
          placeholder="uuid ou nom-utilisateur"
        />
      </label>
      <label className="block space-y-1 text-sm font-semibold">
        {a.suspension.champMotif}
        <Textarea
          name="motif"
          required
          maxLength={500}
          className="mt-1"
          rows={3}
          aria-invalid={champInvalide("motif")}
        />
      </label>
      {etat?.erreurs && etat.erreurs.length > 0 && (
        <ul role="alert" className="space-y-1 text-sm text-hibiscus">
          {etat.erreurs.map((e) => (
            <li key={e}>{a.suspension.erreurs[e as keyof typeof a.suspension.erreurs] ?? e}</li>
          ))}
        </ul>
      )}
      {etat?.refus && (
        <p role="alert" className="text-sm text-hibiscus">
          {a.refus[etat.refus as keyof typeof a.refus] ?? t.commun.erreurInattendue}
        </p>
      )}
      <Button type="submit" disabled={enCours} variant="destructive" className="h-11">
        {enCours ? a.suspension.enCours : a.suspension.bouton}
      </Button>
    </form>
  );
}

// ------------------------------------------------------------------ Tableau des suspensions

export function LigneSuspension({ suspension }: { suspension: Suspension }) {
  const { t, langue } = useTraduction();
  const a = t.plateforme.admin;
  const [etat, action, enCours] = useActionState<EtatSimpleAdmin>(
    actionLeverSuspension.bind(null, suspension.id),
    undefined
  );

  return (
    <tr className={`border-b border-line text-sm ${!suspension.active ? "opacity-50" : ""}`}>
      <td className="py-3 pr-4 font-mono text-xs">{suspension.utilisateurId}</td>
      <td className="py-3 pr-4">{suspension.motif}</td>
      <td className="py-3 pr-4 text-ink-2">
        {new Date(suspension.debut).toLocaleDateString(langue === "en" ? "en-GB" : "fr-FR")}
      </td>
      <td className="py-3 pr-4">
        <span
          className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
            suspension.active
              ? "bg-hibiscus/10 text-hibiscus"
              : "bg-surface text-ink-2"
          }`}
        >
          {suspension.active ? a.suspension.active : a.suspension.levee}
        </span>
      </td>
      <td className="py-3">
        {suspension.active && (
          <form action={action}>
            <Button
              type="submit"
              variant="outline"
              size="sm"
              disabled={enCours}
            >
              {enCours ? a.suspension.enCoursLevee : a.suspension.boutonLever}
            </Button>
            {etat?.refus && (
              <span role="alert" className="ml-2 text-xs text-hibiscus">
                {a.refus[etat.refus as keyof typeof a.refus] ?? t.commun.erreurInattendue}
              </span>
            )}
          </form>
        )}
      </td>
    </tr>
  );
}

// ------------------------------------------------------------------ Paramètres

export function LigneParametre({ parametre }: { parametre: Parametre }) {
  const { t, langue } = useTraduction();
  const a = t.plateforme.admin;
  const [etat, action, enCours] = useActionState<EtatParametre, FormData>(
    actionMettreAJourParametre,
    undefined
  );

  return (
    <tr className="border-b border-line text-sm">
      <td className="py-3 pr-4 font-mono text-xs font-semibold">{parametre.cle}</td>
      <td className="py-3 pr-4" colSpan={2}>
        <form action={action} className="flex items-center gap-2">
          <input type="hidden" name="cle" value={parametre.cle} />
          <Input
            name="valeur"
            defaultValue={parametre.valeur ?? ""}
            className="h-8 w-48 text-sm"
            aria-label={a.parametre.valeur}
            aria-invalid={etat?.erreurs?.includes("valeur") ? true : undefined}
          />
          <Button type="submit" variant="outline" size="sm" disabled={enCours}>
            {enCours ? a.parametre.enCours : a.parametre.bouton}
          </Button>
          {etat?.refus && (
            <span role="alert" className="text-xs text-hibiscus">
              {a.refus[etat.refus as keyof typeof a.refus] ?? t.commun.erreurInattendue}
            </span>
          )}
        </form>
      </td>
      <td className="py-3 text-xs text-ink-2">
        {parametre.modifieLe
          ? new Date(parametre.modifieLe).toLocaleDateString(langue === "en" ? "en-GB" : "fr-FR")
          : "—"}
      </td>
    </tr>
  );
}

// ------------------------------------------------------------------ Accès support

export function LigneAccesSupport({ acces }: { acces: AccesSupport }) {
  const { t } = useTraduction();
  const a = t.plateforme.admin;
  const [etat, action, enCours] = useActionState<EtatSimpleAdmin>(
    actionFermerAccesSupport.bind(null, acces.id),
    undefined
  );

  return (
    <tr className="border-b border-line text-sm">
      <td className="py-3 pr-4 font-mono text-xs">{acces.demandeurId}</td>
      <td className="py-3 pr-4 font-mono text-xs">{acces.institutionId}</td>
      <td className="py-3 pr-4">
        <span
          className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
            acces.etat === "ACCEPTE"
              ? "bg-emeraude/10 text-emeraude"
              : acces.etat === "EN_ATTENTE"
              ? "bg-saffron/10 text-on-saffron"
              : "bg-surface text-ink-2"
          }`}
        >
          {a.support.etats[acces.etat as keyof typeof a.support.etats] ?? acces.etat}
        </span>
      </td>
      <td className="py-3">
        {(acces.etat === "EN_ATTENTE" || acces.etat === "ACCEPTE") && (
          <form action={action}>
            <Button
              type="submit"
              variant="outline"
              size="sm"
              disabled={enCours}
            >
              {enCours ? a.support.fermetureEnCours : a.support.fermer}
            </Button>
            {etat?.refus && (
              <span role="alert" className="ml-2 text-xs text-hibiscus">
                {a.refus[etat.refus as keyof typeof a.refus] ?? t.commun.erreurInattendue}
              </span>
            )}
          </form>
        )}
      </td>
    </tr>
  );
}
