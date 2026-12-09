"use client"
import { useActionState } from "react"
import Link from "next/link"
import { CircleCheck, MailCheck } from "lucide-react"
import { Panneau } from "@/components/commun/elements"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useTraduction } from "@/i18n/client"
import { confirmerEmail, renvoyerVerification, type EtatConfirmation, type EtatRenvoi } from "./actions-inscription"

/** Formulaire de renvoi du lien de vérification (CU01, 6a). Réponse neutre. */
export function RenvoiVerification({ email }: { email?: string }) {
  const { t } = useTraduction()
  const v = t.comptes.verification
  const [etat, action, enCours] = useActionState<EtatRenvoi, FormData>(renvoyerVerification, undefined)
  return (
    <form action={action} className="mt-4 space-y-3" noValidate>
      {email ? <input type="hidden" name="email" value={email} /> : (
        <label className="block space-y-1 text-sm font-semibold">{t.comptes.inscription.email}
          <Input name="email" type="email" autoComplete="email" required className="h-11" />
        </label>
      )}
      <Button type="submit" variant="outline" disabled={enCours}>{v.renvoyer}</Button>
      {etat?.statut && (
        <p role="status" className={etat.statut === "renvoye" ? "text-sm text-kola" : "text-sm text-hibiscus"}>
          {etat.statut === "renvoye" ? v.renvoye : etat.statut === "emailInvalide" ? t.comptes.inscription.erreurs.emailInvalide : v.indisponible}
        </p>
      )}
    </form>
  )
}

/** Après l'inscription : « vérifiez votre boîte ». */
export function VerificationEnvoyee({ email }: { email: string }) {
  const { t } = useTraduction()
  const v = t.comptes.verification
  return (
    <Panneau className="mt-6">
      <MailCheck className="size-8 text-indigo" aria-hidden />
      <p className="mt-3">{v.envoye(email)}</p>
      <p className="mt-2 text-sm text-ink-2">{v.pasRecu}</p>
      <RenvoiVerification email={email} />
    </Panneau>
  )
}

/** Lien reçu par e-mail : un clic confirme l'adresse (CU01, étapes 6-7). */
export function ConfirmationEmail({ jeton }: { jeton: string }) {
  const { t } = useTraduction()
  const v = t.comptes.verification
  const [etat, action, enCours] = useActionState<EtatConfirmation, FormData>(confirmerEmail, undefined)
  if (etat?.statut === "active") {
    return (
      <Panneau className="mt-6">
        <CircleCheck className="size-8 text-kola" aria-hidden />
        <h2 className="mt-3 text-xl font-semibold">{v.titreActive}</h2>
        <p className="mt-2 text-ink-2">{v.active}</p>
        <Link href="/connexion" className="mt-5 inline-flex h-11 items-center rounded-full bg-indigo px-6 font-heading font-semibold text-on-indigo hover:bg-indigo-hover">{t.comptes.connexion.seConnecter}</Link>
      </Panneau>
    )
  }
  if (etat?.statut === "expire") {
    return (
      <Panneau className="mt-6">
        <h2 className="text-xl font-semibold">{v.titreExpire}</h2>
        <p className="mt-2 text-ink-2">{v.expire}</p>
        <RenvoiVerification />
      </Panneau>
    )
  }
  return (
    <Panneau className="mt-6">
      <p className="text-ink-2">{v.confirmerDescription}</p>
      <form action={action} className="mt-5">
        <input type="hidden" name="token" value={jeton} />
        <Button type="submit" disabled={enCours} className="h-11 px-6 text-base">{v.confirmer}</Button>
      </form>
      {etat?.statut === "indisponible" && <p role="alert" className="mt-3 text-sm text-hibiscus">{v.indisponible}</p>}
    </Panneau>
  )
}
