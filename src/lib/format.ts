/** Montants en FCFA (XAF), toujours entiers : « 12 500 FCFA ». */
export const nombre = (v: number, d = 0) =>
  new Intl.NumberFormat("fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d }).format(v).replace(/[\u202f\u2009]/g, "\u00a0");
/** Espace insécable classique (U+00A0) : l'espace fine n'existe pas dans toutes nos polices. */
export const montant = (v: number) => `${nombre(Math.round(v))}\u00a0FCFA`;

const dateLongue = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" });
const dateCourte = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" });
const heure = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" });
export const date = (iso: string) => dateLongue.format(new Date(iso));

/** Date longue dans la langue de l'interface (« 3 décembre 2026 », « 3 December 2026 »). */
export const dateSelon = (langue: string) => {
  const f = new Intl.DateTimeFormat(langue === "en" ? "en-GB" : "fr-FR", { day: "numeric", month: "long", year: "numeric" });
  return (iso: string) => f.format(new Date(iso));
};
export const dateC = (iso: string) => dateCourte.format(new Date(iso));
export const dateHeure = (iso: string) => `${dateCourte.format(new Date(iso))} à ${heure.format(new Date(iso))}`;

/** « dans 2 jours », « il y a 3 heures » : pour les échéances. */
export function relatif(iso: string, maintenant = new Date("2026-12-08T09:00:00")) {
  const ms = new Date(iso).getTime() - maintenant.getTime();
  const rtf = new Intl.RelativeTimeFormat("fr-FR", { numeric: "auto" });
  const h = Math.round(ms / 3_600_000);
  if (Math.abs(h) < 24) return rtf.format(h, "hour");
  return rtf.format(Math.round(h / 24), "day");
}
