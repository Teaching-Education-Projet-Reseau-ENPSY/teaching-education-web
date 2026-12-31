import { createHash } from "node:crypto";
import type { Jetons } from "./jetons";

/**
 * Un seul renouvellement à la fois par session.
 *
 * Le Kernel fait tourner le jeton de renouvellement : chaque usage en rend un nouveau et révoque
 * l'ancien. Deux requêtes qui renouvellent en même temps (rafraîchissement de l'écran d'export,
 * préchargement, deux onglets) présenteraient donc le même jeton, et la seconde serait refusée.
 *
 * Les requêtes qui arrivent pendant un renouvellement attendent son résultat. Ce résultat reste
 * servi pendant DUREE_RESULTAT_MS : une requête partie avec l'ancien cookie, avant que le
 * navigateur ait reçu le nouveau, reprend les nouveaux jetons au lieu d'être refusée. Un refus
 * est retenu aussi, pour reconnaître le jeton quand le navigateur le représente.
 *
 * La mémoire est celle du processus Node : suffisant pour une instance (image standalone). Avec
 * plusieurs instances, il faudrait un magasin partagé ou une affinité de session.
 */

export const DUREE_RESULTAT_MS = 60_000;
const ENTREES_MAX = 5_000;

type Entree =
  | { etat: "enCours"; promesse: Promise<Jetons> }
  | { etat: "fait"; jetons: Jetons; jusqua: number }
  | { etat: "refuse"; jusqua: number };

const entrees = new Map<string, Entree>();

/** Les jetons ne sont pas gardés en clair comme clés. */
const cle = (jeton: string) => createHash("sha256").update(jeton).digest("base64url");

function purger(maintenant: number) {
  for (const [k, e] of entrees) if (e.etat !== "enCours" && e.jusqua <= maintenant) entrees.delete(k);
  // Dernier recours : les plus anciennes d'abord (ordre d'insertion de Map).
  for (const k of entrees.keys()) {
    if (entrees.size <= ENTREES_MAX) break;
    if (entrees.get(k)?.etat !== "enCours") entrees.delete(k);
  }
}

export class RenouvellementRefuse extends Error {
  constructor(public readonly deja: boolean, public readonly cause?: unknown) {
    super("Renouvellement de session refusé.");
  }
}

/**
 * Renouvelle avec `appel` au plus une fois par jeton de renouvellement. Lève RenouvellementRefuse
 * si le Kernel a refusé ce jeton (deja = true : refus déjà connu, le Kernel n'a pas été rappelé).
 * Une autre erreur (Kernel injoignable) est relancée telle quelle et n'est pas retenue.
 */
export async function renouvelerUneFois(jeton: string, appel: () => Promise<Jetons>, estRefus: (e: unknown) => boolean, maintenant = Date.now()): Promise<Jetons> {
  const k = cle(jeton);
  const e = entrees.get(k);
  if (e?.etat === "enCours") return e.promesse;
  if (e?.etat === "fait" && e.jusqua > maintenant) return e.jetons;
  if (e?.etat === "refuse" && e.jusqua > maintenant) throw new RenouvellementRefuse(true);

  purger(maintenant);
  const promesse = appel().then(
    jetons => {
      entrees.set(k, { etat: "fait", jetons, jusqua: Date.now() + DUREE_RESULTAT_MS });
      return jetons;
    },
    (erreur: unknown) => {
      if (estRefus(erreur)) {
        entrees.set(k, { etat: "refuse", jusqua: Date.now() + DUREE_RESULTAT_MS });
        throw new RenouvellementRefuse(false, erreur);
      }
      entrees.delete(k);
      throw erreur;
    }
  );
  entrees.set(k, { etat: "enCours", promesse });
  return promesse;
}

/** Pour les tests. */
export function oublierRenouvellements() {
  entrees.clear();
}
