"use client"
import { useState } from "react"
import { Eye, EyeOff } from "lucide-react"
import { Input } from "@/components/ui/input"
import { useTraduction } from "@/i18n/client"

/** Champ mot de passe avec bouton afficher / masquer (libellé et état annoncés). */
export function ChampMotDePasse({ nom = "motDePasse", libelle, autoComplete = "current-password", aide, invalide = false }: {
  nom?: string; libelle: string; autoComplete?: "current-password" | "new-password"; aide?: string; invalide?: boolean
}) {
  const { t } = useTraduction()
  const c = t.comptes.connexion
  const [visible, setVisible] = useState(false)
  const idAide = aide ? `aide-${nom}` : undefined
  return (
    <div className="space-y-1">
      <label className="block space-y-1 text-sm font-semibold">
        {libelle}
        <span className="relative block">
          <Input name={nom} type={visible ? "text" : "password"} autoComplete={autoComplete} required className="h-11 pr-11"
            aria-invalid={invalide || undefined} aria-describedby={idAide} />
          <button type="button" onClick={() => setVisible(v => !v)} aria-label={visible ? c.masquerMotDePasse : c.afficherMotDePasse} aria-pressed={visible}
            className="absolute right-1 top-1/2 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-[var(--radius)] text-ink-2 hover:bg-surface-2">
            {visible ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
          </button>
        </span>
      </label>
      {aide && <p id={idAide} className="text-xs text-ink-2">{aide}</p>}
    </div>
  )
}
