// Fausse API de la certification (contrat certification.yaml, M6), branchée sur faux-services.mjs.
// Partie publique : vérification d'un document par son code, PDF et comparaison d'empreinte.
import { createHash } from "node:crypto";

const INSTITUTION = "11111111-aaaa-4aaa-8aaa-000000000001";
const pdfDe = code => Buffer.from(`%PDF-1.4\n% document de test ${code}\n%%EOF\n`);
const empreinteDe = octets => createHash("sha256").update(octets).digest("hex");

const DOCUMENTS_INITIAUX = [
  { code: "AAAABBBBCCCCDDDDEEEE", type: "CERTIFICAT_REUSSITE", etat: "VALIDE", titulaireNom: "Esther Ngo", formationTitre: "Administration réseau", moyenne: 14.25, seuil: 12, emisLe: "2026-12-10T09:00:00Z", etatEmetteur: "VERIFIEE" },
  { code: "RRRRRRRRRRRRRRRRRRRR", type: "ATTESTATION_SUIVI", etat: "REVOQUE", revoqueLe: "2026-12-15T09:00:00Z", titulaireNom: "Paul Essomba", formationTitre: "Administration réseau", emisLe: "2026-12-01T09:00:00Z", etatEmetteur: "VERIFIEE" },
  { code: "SSSSSSSSSSSSSSSSSSSS", type: "ATTESTATION_SUIVI", etat: "VALIDE", titulaireNom: "Awa Mbarga", formationTitre: "Administration réseau", emisLe: "2026-12-02T09:00:00Z", etatEmetteur: "SUSPENDUE" },
  { code: "ZZZZZZZZZZZZZZZZZZZZ", type: "ATTESTATION_SUIVI", etat: "VALIDE", titulaireNom: "Jean Faux", formationTitre: "Administration réseau", emisLe: "2026-12-02T09:00:00Z", etatEmetteur: "VERIFIEE", altere: true }
];
export const DOCUMENTS = [];
export function certificationInitiale() { DOCUMENTS.length = 0; DOCUMENTS.push(...DOCUMENTS_INITIAUX.map(d => ({ ...d }))); }
certificationInitiale();

const lisible = code => code.replace(/(.{4})(?!$)/g, "$1-");
/** VerificationReponse : un document révoqué ne montre ni titulaire, ni formation, ni empreinte. */
function vuePublique(d) {
  const base = { code: lisible(d.code), type: d.type, etat: d.etat, revoqueLe: d.revoqueLe ?? null, institutionId: INSTITUTION, etatEmetteur: d.etatEmetteur ?? "VERIFIEE" };
  const vide = { titulaireNom: null, formationTitre: null, coursId: null, version: null, moyenne: null, seuil: null, emisLe: null, etatEmetteurALEmission: null, integrite: null, empreinte: null, origineNom: null };
  if (d.etat === "REVOQUE") return { ...base, ...vide };
  return { ...base, ...vide, titulaireNom: d.titulaireNom, formationTitre: d.formationTitre, coursId: d.coursId ?? "c0c0c0c0-0000-4000-8000-000000000001", version: 1,
    moyenne: d.moyenne ?? null, seuil: d.seuil ?? null, emisLe: d.emisLe, etatEmetteurALEmission: "VERIFIEE",
    integrite: d.altere ? "ALTEREE" : "INTACTE", empreinte: empreinteDe(pdfDe(d.code)), origineNom: "DECLARE_PAR_L_INSTITUTION" };
}

/** Routes /api/public/certificats/{code}[/pdf|/empreinte]. true : réponse envoyée. */
export async function routeVerification(req, res, { json, erreur, violations, lireCorps }) {
  const m = /^\/api\/public\/certificats\/([^/?]+)(\/pdf|\/empreinte)?$/.exec(req.url);
  if (!m) return false;
  if (req.headers.authorization) violations.push({ chemin: req.url, raison: "jeton envoyé à une route publique" });
  const code = decodeURIComponent(m[1]).replace(/[\s-]/g, "").toUpperCase();
  const d = DOCUMENTS.find(x => x.code === code);
  const introuvable = () => { erreur(404, "RESSOURCE_INTROUVABLE", "Document introuvable."); return true; };
  if (!d) return introuvable();
  if (!m[2] && req.method === "GET") { json(res, 200, vuePublique(d)); return true; }
  if (m[2] === "/pdf" && req.method === "GET") {
    if (d.etat !== "VALIDE") return introuvable();
    res.writeHead(200, { "content-type": "application/pdf" }); res.end(pdfDe(d.code)); return true;
  }
  if (m[2] === "/empreinte" && req.method === "POST") {
    const corps = await lireCorps(req);
    if (Object.keys(corps).join(",") !== "empreinte" || !/^[0-9a-f]{64}$/i.test(corps.empreinte)) {
      violations.push({ chemin: req.url, contrat: "certification.yaml", corps }); erreur(400, "EMPREINTE_INVALIDE", "Empreinte invalide."); return true;
    }
    json(res, 200, { concorde: corps.empreinte.toLowerCase() === empreinteDe(pdfDe(d.code)) }); return true;
  }
  return introuvable();
}
