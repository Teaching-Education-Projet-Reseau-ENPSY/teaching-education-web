// Fausse API de l'édition des cours (contrat catalogue.yaml, M6) et des fichiers (plateforme.yaml, M9 ;
// POST /api/files du core FILE), branchée sur faux-services.mjs. Mêmes refus que VersionCours et
// CoursService ; un corps hors contrat est une violation, qui fait échouer le test.
import { randomUUID } from "node:crypto";

const TYPES = ["VIDEO", "AUDIO", "DOCUMENT", "TEXTE", "LIEN", "QUIZ"];
const FICHIERS = ["VIDEO", "AUDIO", "DOCUMENT"];
const TYPES_CONTENU = ["application/pdf", "image/jpeg", "image/png", "video/mp4", "audio/mpeg", "audio/mp4"];
export const COURS = [];
const fichiersKernel = new Map();
const fichiersRattaches = new Map();

const maintenant = () => new Date().toISOString();
const unite = (u) => ({ id: randomUUID(), titre: "", ordre: 1, type: "TEXTE", obligatoire: true, telechargeable: false, apercu: false, nombreElements: null, contenu: null, ...u });
const contenu = (c) => ({ fichierId: null, texte: null, url: null, ...c });
function versionNeuve(numero, v) {
  return { id: randomUUID(), numero, etat: "BROUILLON", titre: "", description: "", langue: "fr", categorie: null, niveau: null, motifDecision: null, creeLe: "2026-12-20T08:00:00Z", soumiseLe: null, publieeLe: null, revision: 0, sections: [], ...v };
}
export const COURS_EN_REVUE = "abababab-0000-4000-8000-000000000001";
export const COURS_PUBLIE = "abababab-0000-4000-8000-000000000002";
export const COURS_REFUSE = "abababab-0000-4000-8000-000000000003";

export function coursInitiaux() {
  COURS.length = 0; fichiersKernel.clear(); fichiersRattaches.clear();
  const plan = () => [{ id: randomUUID(), titre: "Prise en main", ordre: 1, unites: [unite({ titre: "Installer l'outil", contenu: contenu({ texte: "Téléchargez l'outil, puis ouvrez-le." }) })] }];
  const base = { diffusion: "PUBLIC_GRATUIT", institutionId: null, creeLe: "2026-12-20T08:00:00Z", auteurId: "u-vendeur" };
  COURS.push(
    { ...base, id: COURS_EN_REVUE, decisions: [{ version: 1, decision: "SOUMISE", motif: null, acteurId: "u-vendeur", decideLe: "2026-12-21T08:00:00Z" }],
      versions: [versionNeuve(1, { etat: "EN_REVUE", titre: "Tableur pour débuter", description: "Les bases du tableur.", categorie: "Bureautique", niveau: "DEBUTANT", soumiseLe: "2026-12-21T08:00:00Z", revision: 4, sections: plan() })] },
    { ...base, id: COURS_PUBLIE, decisions: [{ version: 1, decision: "PUBLIEE", motif: null, acteurId: "u-plateforme", decideLe: "2026-12-19T08:00:00Z" }],
      versions: [versionNeuve(1, { etat: "PUBLIE", titre: "Traitement de texte", categorie: "Bureautique", niveau: "DEBUTANT", soumiseLe: "2026-12-18T08:00:00Z", publieeLe: "2026-12-19T08:00:00Z", revision: 6, sections: plan() })] },
    { ...base, id: COURS_REFUSE, diffusion: "PUBLIC_PAYANT", decisions: [{ version: 1, decision: "REFUSEE", motif: "Le son de la vidéo est inaudible.", acteurId: "u-plateforme", decideLe: "2026-12-22T08:00:00Z" }],
      versions: [versionNeuve(1, { etat: "REFUSE", titre: "Montage vidéo", categorie: "Multimédia", niveau: "AVANCE", motifDecision: "Le son de la vidéo est inaudible.", revision: 5, sections: plan() })] }
  );
}
coursInitiaux();

const derniere = c => c.versions.at(-1);
export const vueCours = (c, v = derniere(c), liens = false) => ({
  id: c.id, auteurId: c.auteurId, diffusion: c.diffusion, institutionId: c.institutionId, creeLe: c.creeLe,
  version: { ...v, sections: v.sections.map(s => ({ ...s, unites: s.unites.map(u => ({ ...u,
    contenu: u.contenu && { ...u.contenu, lienLecture: liens && u.contenu.fichierId ? `http://localhost:9101/_fichiers/${u.contenu.fichierId}?sig=test` : null } })) })) }
});
export const resume = c => { const v = derniere(c); return { id: c.id, diffusion: c.diffusion, institutionId: c.institutionId, version: v.numero, etat: v.etat, titre: v.titre, langue: v.langue, categorie: v.categorie, niveau: v.niveau, creeLe: c.creeLe, soumiseLe: v.soumiseLe, publieeLe: v.publieeLe }; };
export function pageDe(liste, url) {
  const page = Number(url.searchParams.get("page") ?? 0), taille = Number(url.searchParams.get("taille") ?? 20);
  return { elements: liste.slice(page * taille, (page + 1) * taille), page, taille, total: liste.length, pages: Math.ceil(liste.length / taille) };
}
const chaine = (v, max) => typeof v === "string" && v.trim() !== "" && v.length <= max;
const cles = (corps, requis, facultatifs = []) => requis.every(k => k in corps) && Object.keys(corps).every(k => requis.includes(k) || facultatifs.includes(k));
const DESCRIPTIF = ["description", "langue", "categorie", "niveau"];
const descriptifConforme = c => chaine(c.titre, 200) && (c.description === undefined || chaine(c.description, 4000)) && (c.langue === undefined || /^[a-z]{2}$/.test(c.langue))
  && (c.categorie === undefined || chaine(c.categorie, 60)) && (c.niveau === undefined || ["DEBUTANT", "INTERMEDIAIRE", "AVANCE"].includes(c.niveau));
const uniteConforme = c => cles(c, ["titre", "type"], ["obligatoire", "telechargeable", "apercu", "nombreElements"]) && chaine(c.titre, 200) && TYPES.includes(c.type)
  && !(c.telechargeable && !FICHIERS.includes(c.type)) && !(c.apercu && c.type === "QUIZ") && (c.nombreElements === undefined || (Number.isInteger(c.nombreElements) && c.nombreElements >= 1));
const renumeroter = liste => liste.forEach((x, i) => { x.ordre = i + 1; });

/** POST /api/files du core FILE : multipart, champ `file`, réponse { success, data: { id } }. */
export async function routeFichierKernel(req, res, { json, violations, journal, client }) {
  if (req.url !== "/api/files" || req.method !== "POST") return false;
  const morceaux = [];
  for await (const m of req) morceaux.push(m);
  const brut = Buffer.concat(morceaux);
  const entete = brut.subarray(0, 2000).toString("latin1");
  const champ = /content-disposition: form-data; name="([^"]+)"; filename="([^"]*)"/i.exec(entete);
  if (req.headers["x-client-id"] !== client.id || req.headers["x-api-key"] !== client.secret || !req.headers["x-tenant-id"]) violations.push({ chemin: req.url, raison: "application ou tenant absent" });
  if (!String(req.headers["content-type"]).startsWith("multipart/form-data") || champ?.[1] !== "file") {
    violations.push({ chemin: req.url, raison: "champ multipart « file » attendu" }); json(res, 400, { success: false, errorCode: "INVALID" }); return true;
  }
  const sub = JSON.parse(Buffer.from((req.headers.authorization ?? "").split(".")[1] ?? "", "base64url").toString()).sub;
  const id = randomUUID();
  const debut = brut.indexOf("\r\n\r\n") + 4;
  const taille = brut.lastIndexOf("\r\n--") - debut;
  fichiersKernel.set(id, { proprietaire: sub, taille });
  journal.push({ service: "kernel", chemin: "/api/files", parametres: { nom: champ[2], taille: String(taille) } });
  json(res, 200, { success: true, data: { id, fileName: champ[2] }, errorCode: null });
  return true;
}

/** true : réponse envoyée. */
export async function routeCours(req, res, { sub, json, erreur, violations, lireCorps }) {
  const url = new URL(req.url, "http://api");
  const chemin = url.pathname;
  const repondre = (code, corps) => { json(res, code, corps); return true; };
  const refuser = (status, code, message = code) => { erreur(status, code, message); return true; };
  const ecart = corps => { violations.push({ chemin: req.url, contrat: "catalogue.yaml", corps }); return refuser(400, "REQUETE_INVALIDE"); };

  if (chemin === "/api/plateforme/fichiers-publics" && req.method === "POST") {
    const corps = await lireCorps(req);
    if (!cles(corps, ["kernelFileId", "usage", "nom", "typeMime", "tailleOctets"]) || corps.usage !== "CONTENU" || !chaine(corps.nom, 255)) return ecart(corps);
    const f = fichiersKernel.get(corps.kernelFileId);
    if (!f) return refuser(404, "RESSOURCE_INTROUVABLE");
    if (f.proprietaire !== sub) return refuser(403, "ACCES_REFUSE");
    if (!TYPES_CONTENU.includes(corps.typeMime)) return refuser(400, "FICHIER_INVALIDE");
    if (f.taille !== corps.tailleOctets) violations.push({ chemin: req.url, raison: `taille reçue ${f.taille}, annoncée ${corps.tailleOctets}` });
    const id = randomUUID();
    fichiersRattaches.set(id, { ...f, usage: corps.usage });
    return repondre(201, { id, ...corps, institutionId: null, proprietaireId: sub, creeLe: maintenant() });
  }
  if (!chemin.startsWith("/api/catalogue/cours")) return false;

  if (chemin === "/api/catalogue/cours" && req.method === "GET") {
    if ([...url.searchParams.keys()].some(k => !["etat", "diffusion", "page", "taille"].includes(k))) return ecart("paramètre hors contrat");
    const etat = url.searchParams.get("etat");
    return repondre(200, pageDe(COURS.filter(c => c.auteurId === sub && !c.institutionId && (!etat || derniere(c).etat === etat)).map(resume), url));
  }
  if (chemin === "/api/catalogue/cours" && req.method === "POST") {
    const corps = await lireCorps(req);
    if (!cles(corps, ["titre", "diffusion"], DESCRIPTIF) || !descriptifConforme(corps) || !["PUBLIC_GRATUIT", "PUBLIC_PAYANT"].includes(corps.diffusion)) return ecart(corps);
    const { diffusion, ...descriptif } = corps;
    const c = { id: randomUUID(), auteurId: sub, diffusion, institutionId: null, creeLe: maintenant(), decisions: [], versions: [versionNeuve(1, { ...descriptif, creeLe: maintenant() })] };
    COURS.unshift(c);
    return repondre(201, vueCours(c));
  }

  const m = /^\/api\/catalogue\/cours\/([^/]+)(?:\/(.+))?$/.exec(chemin);
  const c = m && COURS.find(x => x.id === m[1] && x.auteurId === sub);
  if (!c) return refuser(404, "RESSOURCE_INTROUVABLE");
  const v = derniere(c);
  const reste = m[2] ?? "";
  if (!reste && req.method === "GET") return repondre(200, vueCours(c, v, true));
  if (reste === "decisions" && req.method === "GET") return repondre(200, pageDe([...c.decisions].reverse(), url));
  const change = (code = 200) => { v.revision++; return repondre(code, vueCours(c)); };
  if (reste === "versions" && req.method === "POST") {
    if (!["PUBLIE", "RETIRE"].includes(v.etat)) return refuser(422, "VERSION_DEJA_EN_COURS");
    c.versions.push({ ...structuredClone(v), id: randomUUID(), numero: v.numero + 1, etat: "BROUILLON", motifDecision: null, soumiseLe: null, publieeLe: null, revision: 0,
      sections: structuredClone(v.sections).map(s => ({ ...s, id: randomUUID() })) });
    return repondre(201, vueCours(c));
  }
  if (reste === "diffusion" && req.method === "PUT") {
    const corps = await lireCorps(req);
    if (!cles(corps, ["diffusion"]) || !["PUBLIC_GRATUIT", "PUBLIC_PAYANT"].includes(corps.diffusion)) return ecart(corps);
    if (v.numero !== 1 || !["BROUILLON", "REFUSE"].includes(v.etat)) return refuser(422, "DIFFUSION_FIGEE");
    c.diffusion = corps.diffusion;
    return change();
  }
  if (!["BROUILLON", "REFUSE"].includes(v.etat)) return refuser(422, "VERSION_NON_MODIFIABLE");
  if (reste === "descriptif" && req.method === "PUT") {
    const corps = await lireCorps(req);
    if (!cles(corps, ["titre"], DESCRIPTIF) || !descriptifConforme(corps)) return ecart(corps);
    Object.assign(v, { description: "", categorie: null, niveau: null }, corps);
    return change();
  }
  if (reste === "soumission" && req.method === "POST") {
    if (!v.categorie || !v.niveau || !v.sections.length || v.sections.some(s => !s.unites.length || s.unites.some(u => !u.contenu))) return refuser(422, "COURS_INCOMPLET");
    Object.assign(v, { etat: "EN_REVUE", motifDecision: null, soumiseLe: maintenant() });
    c.decisions.push({ version: v.numero, decision: "SOUMISE", motif: null, acteurId: sub, decideLe: maintenant() });
    return change();
  }
  if (reste === "sections" && req.method === "POST") {
    const corps = await lireCorps(req);
    if (!cles(corps, ["titre"]) || !chaine(corps.titre, 200)) return ecart(corps);
    v.sections.push({ id: randomUUID(), titre: corps.titre, ordre: v.sections.length + 1, unites: [] });
    return change(201);
  }
  let n = /^sections\/([^/]+)(\/position|\/unites)?$/.exec(reste);
  if (n) {
    const i = v.sections.findIndex(s => s.id === n[1]);
    if (i < 0) return refuser(404, "RESSOURCE_INTROUVABLE");
    if (!n[2] && req.method === "DELETE") { v.sections.splice(i, 1); renumeroter(v.sections); return change(); }
    const corps = await lireCorps(req);
    if (!n[2] && req.method === "PUT") { if (!cles(corps, ["titre"]) || !chaine(corps.titre, 200)) return ecart(corps); v.sections[i].titre = corps.titre; return change(); }
    if (n[2] === "/position" && req.method === "PUT") {
      if (!cles(corps, ["position"]) || !Number.isInteger(corps.position) || corps.position < 1 || corps.position > v.sections.length) return ecart(corps);
      v.sections.splice(corps.position - 1, 0, ...v.sections.splice(i, 1)); renumeroter(v.sections);
      return change();
    }
    if (n[2] === "/unites" && req.method === "POST") {
      if (!uniteConforme(corps)) return ecart(corps);
      v.sections[i].unites.push(unite({ ...corps, ordre: v.sections[i].unites.length + 1 }));
      return change(201);
    }
  }
  n = /^unites\/([^/]+)(\/position|\/contenu)?$/.exec(reste);
  if (n) {
    const section = v.sections.find(s => s.unites.some(u => u.id === n[1]));
    if (!section) return refuser(404, "RESSOURCE_INTROUVABLE");
    const j = section.unites.findIndex(u => u.id === n[1]);
    const u = section.unites[j];
    if (!n[2] && req.method === "DELETE") { section.unites.splice(j, 1); renumeroter(section.unites); return change(); }
    if (n[2] === "/contenu" && req.method === "DELETE") { u.contenu = null; return change(); }
    const corps = await lireCorps(req);
    if (!n[2] && req.method === "PUT") {
      if (!uniteConforme(corps)) return ecart(corps);
      if (corps.type !== u.type && u.contenu) return refuser(422, "TYPE_INCOMPATIBLE_AVEC_LE_CONTENU");
      Object.assign(u, { nombreElements: null }, corps);
      return change();
    }
    if (n[2] === "/position" && req.method === "PUT") {
      const cible = v.sections.find(s => s.id === corps.sectionId);
      if (!cles(corps, ["sectionId", "position"]) || !cible) return ecart(corps);
      const max = cible.unites.length + (cible === section ? 0 : 1);
      if (corps.position < 1 || corps.position > max) return ecart(corps);
      section.unites.splice(j, 1); cible.unites.splice(corps.position - 1, 0, u); renumeroter(section.unites); renumeroter(cible.unites);
      return change();
    }
    if (n[2] === "/contenu" && req.method === "PUT") {
      const attendu = FICHIERS.includes(u.type) ? "fichierId" : u.type === "LIEN" ? "url" : "texte";
      if (Object.keys(corps).join(",") !== attendu) return ecart(corps);
      if (attendu === "fichierId" && fichiersRattaches.get(corps.fichierId)?.proprietaire !== sub) return refuser(422, "FICHIER_REFUSE");
      u.contenu = contenu(corps);
      return change();
    }
  }
  return refuser(404, "RESSOURCE_INTROUVABLE");
}
