import { MotifNdop } from "@/components/marque/motif-ndop";
import type { Dictionnaire } from "@/i18n/dictionnaires";
import type { TypeDocument } from "./api-verification";
import { QrVerification } from "./qr-verification";
import { codeLisible } from "./regles";

/**
 * Aperçu d'un document délivré, avec le liseré ndop des documents d'institution (maquette, « Certificat »).
 * L'émetteur est montré par son identifiant tant que l'API ne donne pas son nom.
 */
export function ApercuDocument({ d, t, formatDate }: {
  d: { code: string; type: TypeDocument; titulaireNom: string; formation: string; mention?: string; emisLe: string; institutionId: string };
  t: Dictionnaire["verification"]; formatDate: (date: string) => string;
}) {
  return (
    <article aria-label={t.apercu.titre} className="relative overflow-hidden rounded-[var(--radius-doc)] border border-line bg-surface">
      <div className="relative h-4 bg-band text-on-indigo dark:text-ink"><MotifNdop className="absolute inset-0" opacite={0.5} /></div>
      <div className="grid gap-6 p-6 sm:grid-cols-[1fr_auto] sm:p-8">
        <div className="min-w-0 space-y-4">
          <p className="text-sm text-ink-2">{t.emetteur} <span className="block break-all font-mono text-xs text-ink">{d.institutionId}</span></p>
          <p className="font-heading text-2xl font-semibold sm:text-3xl">{t.types[d.type]}</p>
          <div>
            <p className="text-sm text-ink-2">{t.apercu.delivreA}</p>
            <p className="break-words font-heading text-2xl font-semibold">{d.titulaireNom}</p>
          </div>
          <div>
            <p className="text-sm text-ink-2">{t.apercu.pourLaFormation}</p>
            <p className="font-semibold">{d.formation}</p>
          </div>
          <p className="text-sm text-ink-2">{t.delivreLe} {formatDate(d.emisLe)}{d.mention && <span className="block">{d.mention}</span>}</p>
        </div>
        <div className="flex flex-col items-start gap-2 sm:items-center">
          <QrVerification code={codeLisible(d.code.replace(/-/g, ""))} titre={t.apercu.qrCode} />
          <p className="text-xs text-ink-2">{t.champCode}</p>
          <p className="font-heading text-sm font-semibold tracking-wide tabular">{codeLisible(d.code.replace(/-/g, ""))}</p>
        </div>
      </div>
    </article>
  );
}
