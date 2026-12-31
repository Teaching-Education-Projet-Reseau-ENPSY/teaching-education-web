// Faux Kernel (port 9101), fausse API teaching-education-api (port 9102) et faux portail YowAuth
// (port 9103) pour les tests de bout en bout.
//
// - Le faux Kernel REFUSE (400) tout corps qui ne respecte pas le contrat extrait de la
//   spécification du Kernel (contrat-kernel-auth.json), et signale comme violation tout appel à
//   une route que le SSO interdit au web (login, sign-up, mot de passe, vérification d'e-mail).
// - POST /oauth2/token suit le guide SSO : formulaire, client_secret_post, code à usage unique lié
//   au client, à l'adresse de retour et au PKCE (S256).
// - Le faux portail affiche un lien par compte de test ; le choisir revient sur redirect_uri avec
//   un code et le state reçu.
//
// Comptes du portail :
//   awa@exemple.cm            compte public (sans campus), consentement déjà donné
//   nouveau@exemple.cm        compte public SANS consentement enregistré (contrat comptes.yaml)
//   campus@exemple.cm         compte campus de l'ISL (étudiant)
//   multi@exemple.cm          compte campus membre de deux institutions
//   homonyme@exemple.cm (ISL) et homonyme@exemple.cm (ENSP) : deux comptes, même e-mail
//   vendeur@exemple.cm        compte public avec un versement en cours (suppression différée)
import { createHash, randomUUID } from "node:crypto";
import http from "node:http";
import fs from "node:fs";

const CONTRAT = JSON.parse(fs.readFileSync(new URL("./contrat-kernel-auth.json", import.meta.url), "utf8")).endpoints;
export const INSTITUTION_1 = "11111111-aaaa-4aaa-8aaa-000000000001";
const INSTITUTION_2 = "22222222-bbbb-4bbb-8bbb-000000000002";
const CLIENT = { id: "teaching-education-web-test", secret: "cle-de-test", retour: "http://localhost:3107/auth/callback" };
/** Routes que le web ne doit plus appeler depuis le passage au SSO (docs/kernel/connexion-sso.md). */
const INTERDITES = ["/api/auth/login", "/api/auth/sign-up", "/api/auth/register", "/api/auth/discover-contexts", "/api/auth/select-context",
  "/api/auth/forgot-password", "/api/auth/reset-password", "/api/auth/password-reset/issue", "/api/auth/change-password"];

const journal = [];
const violations = [];
let dureeJeton = 3600;
// Rotation des jetons de renouvellement (note Yowyob) : chaque usage en rend un nouveau et
// révoque l'ancien. Chaque jeton émis est unique (« rt-<sub>[~org]!<n> »).
const revoques = new Set();
let emis = 0;
const nouveauRenouvellement = base => `${base}!${++emis}`;
const sujetRenouvellement = rt => String(rt).replace(/^rt-/, "").split(/[~!]/)[0];
// Délai de réponse de /api/auth/refresh (ms), pour faire se croiser deux renouvellements.
let delaiRenouvellement = 0;
// Taille ajoutée au jeton d'accès (claim permissions), pour simuler le jeton du Kernel de plus de 8 Ko.
let rembourrage = 0;
// Module comptes (contrat comptes.yaml) : politique en vigueur et consentements enregistrés.
const POLITIQUE = { version: "2026-12", enVigueurDepuis: "2026-12-01" };
const COMPTES_PUBLICS = new Set(["u-public", "u-nouveau", "u-vendeur"]);
/** Vendeurs dont M8 signalerait un versement en cours (contrat comptes.yaml, CU02 3a1). */
const VERSEMENT_EN_COURS = new Set(["u-vendeur"]);
/** Demandes de suppression : sub → SuppressionReponse. */
const suppressions = new Map();
const consentements = new Map();
const consentementsInitiaux = () => {
  consentements.clear(); suppressions.clear();
  for (const sub of ["u-public", "u-vendeur"]) consentements.set(sub, { id: `c-${sub}`, document: "POLITIQUE_CONFIDENTIALITE", version: POLITIQUE.version, accepteLe: "2026-12-02T10:00:00Z" });
};
consentementsInitiaux();
/** Comptes refusés par l'API comme par ses filtres de sécurité : sub → COMPTE_SUPPRIME | COMPTE_SUSPENDU. */
const comptesFermes = new Map();
// Exports des données (contrat comptes.yaml) : sub → demandes, plus récentes d'abord. Une demande
// passe à PRET 1,5 s après, comme la production en tâche de fond de l'API.
const exportsDonnees = new Map();
const DELAI_PRODUCTION = 1500;
const exportsDe = sub => {
  const liste = exportsDonnees.get(sub) ?? [];
  for (const e of liste) {
    if (e.etat === "EN_PREPARATION" && !e.figee && Date.now() - Date.parse(e.demandeLe) >= DELAI_PRODUCTION) {
      e.etat = "PRET"; e.pretLe = new Date().toISOString();
      e.disponibleJusquAu = new Date(Date.now() + 7 * 86400000).toISOString(); e.tailleOctets = 2150;
    }
  }
  return liste;
};
/** Codes d'autorisation émis par le portail : code → { sub, challenge, client, retour, utilise }. */
const codes = new Map();

const COMPTES_PORTAIL = [
  { libelle: "awa@exemple.cm", sub: "u-public", email: "awa@exemple.cm" },
  { libelle: "nouveau@exemple.cm", sub: "u-nouveau", email: "nouveau@exemple.cm" },
  { libelle: "vendeur@exemple.cm", sub: "u-vendeur", email: "vendeur@exemple.cm" },
  { libelle: "campus@exemple.cm", sub: "u-campus", email: "campus@exemple.cm", organisation: "org-isl" },
  { libelle: "admin@exemple.cm", sub: "u-admin", email: "admin@exemple.cm", organisation: "org-isl" },
  { libelle: "formateur@exemple.cm", sub: "u-formateur", email: "formateur@exemple.cm", organisation: "org-isl" },
  { libelle: "multi@exemple.cm", sub: "u-multi", email: "multi@exemple.cm", organisation: "org-isl" },
  { libelle: "homonyme@exemple.cm (ISL)", sub: "u-hom-isl", email: "homonyme@exemple.cm", organisation: "org-isl" },
  { libelle: "homonyme@exemple.cm (ENSP)", sub: "u-hom-ensp", email: "homonyme@exemple.cm", organisation: "org-ensp" },
  // Un seul campus (ENSP), mais YowAuth ouvre la session dans une autre organisation (ISL).
  { libelle: "etudiant-ensp@exemple.cm", sub: "u-etu-ensp", email: "etudiant-ensp@exemple.cm", organisation: "org-isl" }
];
const EMAILS = Object.fromEntries(COMPTES_PORTAIL.map(c => [c.sub, c.email]));

const b64 = o => Buffer.from(JSON.stringify(o)).toString("base64url");
// Le jeton porte l'e-mail réel du compte, comme celui du Kernel (claim email).
// Organisation Kernel de la session de chaque utilisateur (claim organizationId) : posée à la
// connexion, changée par switch-context, gardée par le renouvellement.
const orgCourante = new Map();
const jeton = (sub, duree) => `${b64({ alg: "none" })}.${b64({ sub, email: EMAILS[sub] ?? `${sub}@exemple.cm`, preferredUsername: sub, tenantId: "t", organizationId: orgCourante.get(sub) ?? null, exp: Math.floor(Date.now() / 1000) + duree, ...(rembourrage ? { permissions: "p".repeat(rembourrage) } : {}) })}.sig`;
const contenuJeton = req => { try { return JSON.parse(Buffer.from((req.headers.authorization ?? "").split(".")[1] ?? "", "base64url").toString()); } catch { return {}; } };
const lireBrut = req => new Promise(r => { let d = ""; req.on("data", c => (d += c)); req.on("end", () => r(d)); });
const enJson = brut => { try { return brut ? JSON.parse(brut) : {}; } catch { return {}; } };
const json = (res, code, corps) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(corps)); };
const ok = (res, data) => json(res, 200, { success: true, data });
const ko = (res, code, message = "", errorCode = null) => json(res, code, { success: false, message, errorCode });
const echapper = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

function ecartContrat(chemin, corps) {
  const c = CONTRAT[chemin];
  if (!c?.schema) return null;
  const inconnus = Object.keys(corps).filter(k => !c.proprietes.includes(k));
  const manquants = c.obligatoires.filter(k => corps[k] === undefined || corps[k] === "");
  return inconnus.length || manquants.length ? { chemin, inconnus, manquants } : null;
}

function sujetDuJeton(req) {
  try { return JSON.parse(Buffer.from((req.headers.authorization ?? "").split(".")[1] ?? "", "base64url").toString()).sub; } catch { return null; }
}

/** POST /oauth2/token (guide SSO, client_secret_post). */
function echangerCode(req, res, brut) {
  if (!String(req.headers["content-type"]).startsWith("application/x-www-form-urlencoded")) return json(res, 400, { error: "invalid_request" });
  const f = Object.fromEntries(new URLSearchParams(brut));
  const attendus = ["client_id", "client_secret", "grant_type", "code", "redirect_uri", "code_verifier"];
  const ecart = Object.keys(f).filter(k => !attendus.includes(k)).concat(attendus.filter(k => !f[k]));
  if (ecart.length) { violations.push({ chemin: "/oauth2/token", champs: ecart }); return json(res, 400, { error: "invalid_request" }); }
  if (f.client_id !== CLIENT.id || f.client_secret !== CLIENT.secret) return json(res, 401, { error: "invalid_client" });
  const c = codes.get(f.code);
  if (!c || c.utilise || c.client !== f.client_id || c.retour !== f.redirect_uri) return json(res, 400, { error: "invalid_grant" });
  // Un code présenté une fois, même avec une mauvaise preuve, est brûlé (guide SSO).
  c.utilise = true;
  if (createHash("sha256").update(f.code_verifier, "ascii").digest("base64url") !== c.challenge) return json(res, 400, { error: "invalid_grant" });
  const compte = COMPTES_PORTAIL.find(x => x.sub === c.sub);
  orgCourante.set(c.sub, compte?.organisation ?? null);
  res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" });
  res.end(JSON.stringify({
    access_token: jeton(c.sub, dureeJeton), token_type: "Bearer", expires_in: dureeJeton,
    refresh_token: nouveauRenouvellement(`rt-${c.sub}`), refresh_expires_in: 1209600, scope: "openid",
    tenant_id: "t", organization_id: compte?.organisation ?? null, agency_id: null, user_id: c.sub
  }));
}

// Organisations Kernel des institutions : M3 les crée avec le code de l'institution.
const ORGANISATIONS = {
  [INSTITUTION_1]: { organizationId: "org-isl", code: "ISL", nom: "Institut Supérieur de Logistique" },
  [INSTITUTION_2]: { organizationId: "org-ensp", code: "ENSP", nom: "École Nationale Supérieure Polytechnique" }
};
const contextesTest = { mfa: [], nonEligibles: [] };
let pannes = [];

/** GET /api/auth/me/contexts et POST /api/auth/switch-context (SDK YowAuth : listWorkContexts, switchWorkContext). */
function routeContextes(req, res, chemin, corps) {
  if (req.headers["x-client-id"] !== CLIENT.id || req.headers["x-api-key"] !== CLIENT.secret) return ko(res, 401, "Application non identifiée", "INVALID_CLIENT");
  if (!req.headers["x-tenant-id"]) return ko(res, 400, "Tenant requis.", "TENANT_REQUIRED");
  const { sub, organizationId: courante = null } = contenuJeton(req);
  if (!sub) return ko(res, 401, "Unauthorized");
  const contextes = (ROLES_INSTITUTIONS[sub] ?? []).map(i => ORGANISATIONS[i.institutionId]).filter(Boolean).map(o => ({
    tenantId: "t", organizationId: o.organizationId, organizationName: o.nom, organizationCode: o.code, organizationWide: false,
    agencies: [{ agencyId: `${o.organizationId}-annexe`, code: "ANX", name: "Annexe", headquarter: false }, { agencyId: `${o.organizationId}-siege`, code: "SIE", name: "Siège", headquarter: true }],
    eligible: !contextesTest.nonEligibles.includes(o.organizationId), reason: contextesTest.nonEligibles.includes(o.organizationId) ? "NOT_SUBSCRIBED" : null,
    current: o.organizationId === courante
  }));
  if (chemin === "/api/auth/me/contexts" && req.method === "GET") {
    if (new URL(req.url, "http://localhost").searchParams.get("clientId") !== CLIENT.id) { violations.push("me/contexts sans ?clientId= de l'application"); return ok(res, { contexts: [] }); }
    return ok(res, { contexts: contextes });
  }
  if (chemin === "/api/auth/switch-context" && req.method === "POST") {
    const ecart = ecartContrat(chemin, corps);
    if (ecart) { violations.push(ecart); return ko(res, 400, "Requête non conforme au contrat", "CONTRAT"); }
    if (corps.clientId !== CLIENT.id) violations.push("switch-context sans clientId de l'application");
    const cible = contextes.find(c => c.tenantId === corps.tenantId && c.organizationId === corps.organizationId);
    if (!cible || !cible.eligible) return ko(res, 403, "Organisation non accessible.", "CONTEXT_FORBIDDEN");
    if (!cible.organizationWide && !cible.agencies.some(a => a.agencyId === corps.agencyId)) return ko(res, 403, "Agence requise.", "AGENCY_REQUIRED");
    journal.push({ service: "kernel", chemin: "switch-context", parametres: { organizationId: corps.organizationId, agencyId: corps.agencyId } });
    if (contextesTest.mfa.includes(corps.organizationId)) return ok(res, { nextStep: "CONFIRM_MFA", mfaToken: "mfa-test" });
    orgCourante.set(sub, corps.organizationId);
    return ok(res, { nextStep: "DONE", selectedTenantId: "t", selectedOrganizationId: corps.organizationId, selectedAgencyId: corps.agencyId,
      session: { accessToken: jeton(sub, 3600), expiresInSeconds: 3600, refreshToken: nouveauRenouvellement(`rt-${sub}~${corps.organizationId}`), refreshExpiresInSeconds: 86400 } });
  }
  return ko(res, 404, "Inconnu");
}

// ------------------------------------------------------------------ faux Kernel
http.createServer(async (req, res) => {
  const brut = await lireBrut(req);
  const corps = enJson(brut);
  const chemin = req.url.split("?")[0];
  // Points de contrôle des tests (hors contrat).
  if (chemin === "/_test/journal") return json(res, 200, { journal, violations });
  if (chemin === "/_test/duree-jeton") { dureeJeton = corps.secondes; return json(res, 200, {}); }
  if (chemin === "/_test/renouvellement") { delaiRenouvellement = corps.delai ?? 0; rembourrage = corps.rembourrage ?? 0; for (const rt of corps.revoquer ?? []) revoques.add(rt); return json(res, 200, {}); }
  if (chemin === "/_test/etat-compte") { if (corps.code) comptesFermes.set(corps.sub, corps.code); else comptesFermes.delete(corps.sub); return json(res, 200, {}); }
  // Fige (figee: true) ou change l'état de la dernière demande d'export d'un compte.
  if (chemin === "/_test/export") { const e = exportsDe(corps.sub)[0]; if (e) Object.assign(e, corps.modif); return json(res, 200, {}); }
  // Contexte Kernel : second facteur exigé (mfa) ou organisation non abonnée (nonEligibles).
  // Panne simulée de l'API : toute lecture (GET) dont le chemin commence par un de ces préfixes répond 503.
  if (chemin === "/_test/pannes") { pannes = corps.prefixes ?? []; return json(res, 200, {}); }
  if (chemin === "/_test/contextes") { contextesTest.mfa = corps.mfa ?? []; contextesTest.nonEligibles = corps.nonEligibles ?? []; return json(res, 200, {}); }
  if (chemin === "/_test/reinitialiser") { pannes = []; contextesTest.mfa = []; contextesTest.nonEligibles = []; orgCourante.clear(); exportsDonnees.clear(); journal.length = 0; violations.length = 0; dureeJeton = 3600; revoques.clear(); delaiRenouvellement = 0; rembourrage = 0; codes.clear(); comptesFermes.clear(); consentementsInitiaux(); ressourcesInitiales(); classesInitiales(); programmesInitiaux(); return json(res, 200, {}); }

  journal.push({ service: "kernel", chemin, cleApi: req.headers["x-api-key"] ?? null, tenant: req.headers["x-tenant-id"] ?? null });
  if (chemin === "/oauth2/token" && req.method === "POST") return echangerCode(req, res, brut);
  if (INTERDITES.includes(chemin) || chemin.startsWith("/api/auth/email-verification/")) {
    violations.push({ chemin, raison: "route interdite au web depuis le SSO" });
    return ko(res, 404, "Interdit");
  }
  // Le SDK envoie le jeton, X-Client-Id et X-Api-Key, sans X-Tenant-Id (le tenant est dans le jeton).
  if (chemin === "/api/auth/me/contexts" || chemin === "/api/auth/switch-context") return routeContextes(req, res, chemin, corps);
  if (!req.headers["x-api-key"] || !req.headers["x-client-id"] || !req.headers["x-tenant-id"]) return ko(res, 401, "Application non identifiée");
  const ecart = ecartContrat(chemin, corps);
  if (ecart) { violations.push(ecart); return ko(res, 400, "Requête non conforme au contrat", "CONTRAT"); }

  switch (chemin) {
    case "/api/auth/refresh": {
      const rt = String(corps.refreshToken);
      if (revoques.has(rt)) return ko(res, 401, "Jeton de renouvellement révoqué.", "INVALID_REFRESH_TOKEN");
      revoques.add(rt);
      if (delaiRenouvellement) await new Promise(r => setTimeout(r, delaiRenouvellement));
      return ok(res, { accessToken: jeton(sujetRenouvellement(rt), 3600), refreshToken: nouveauRenouvellement(rt.split("!")[0]), accessExpiresInSeconds: 3600, refreshExpiresInSeconds: 86400 });
    }
    case "/api/auth/logout": journal.push({ service: "kernel", chemin: "logout", parametres: { refreshToken: String(corps.refreshToken) } }); return ok(res, null);
    case "/api/users/me": {
      const sub = sujetDuJeton(req);
      if (!sub) return ko(res, 401, "Unauthorized");
      return ok(res, { "u-public": { id: sub, username: "awa@exemple.cm", firstName: "Awa", lastName: "Mbarga", email: "awa@exemple.cm", emailVerified: false },
        "u-campus": { id: sub, username: "ISL24-0187", firstName: "Esther", lastName: "Ngo", email: "campus@exemple.cm", emailVerified: true } }[sub] ?? { id: sub });
    }
    default: return ko(res, 404, "Inconnu");
  }
}).listen(9101);

// ------------------------------------------------------------------ faux portail YowAuth
http.createServer((req, res) => {
  const url = new URL(req.url, "http://localhost:9103");
  const p = url.searchParams;
  if (url.pathname === "/authorize") {
    journal.push({ service: "portail", chemin: "/authorize", prompt: p.get("prompt"), parametres: Object.fromEntries(p) });
    // Le portail n'envoie jamais une requête invalide vers redirect_uri : il affiche l'erreur.
    const invalide = p.get("response_type") !== "code" || p.get("client_id") !== CLIENT.id || p.get("redirect_uri") !== CLIENT.retour
      || !p.get("state") || !p.get("code_challenge") || p.get("code_challenge_method") !== "S256";
    if (invalide) { res.writeHead(400, { "content-type": "text/html; charset=utf-8" }); return res.end("<h1>Cette application n'est pas correctement déclarée</h1>"); }
    const retour = (q) => `${CLIENT.retour}?${new URLSearchParams({ ...q, state: p.get("state") })}`;
    const liens = COMPTES_PORTAIL.map(c => {
      const code = `code-${c.sub}-${Math.random().toString(36).slice(2)}`;
      codes.set(code, { sub: c.sub, challenge: p.get("code_challenge"), client: CLIENT.id, retour: CLIENT.retour, utilise: false });
      return `<li><a href="${echapper(retour({ code }))}">Continuer : ${echapper(c.libelle)}</a></li>`;
    }).join("");
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    return res.end(`<!doctype html><html lang="fr"><title>YowAuth (test)</title><h1>Portail YowAuth de test</h1>
      <p id="prompt">prompt=${echapper(p.get("prompt") ?? "")}</p><ul>${liens}</ul>
      <a href="${echapper(retour({ error: "access_denied" }))}">Refuser</a></html>`);
  }
  if (url.pathname === "/logout") {
    journal.push({ service: "portail", chemin: "/logout", retour: p.get("post_logout_redirect_uri") });
    res.writeHead(302, { location: p.get("post_logout_redirect_uri") ?? "http://localhost:9103/" });
    return res.end();
  }
  res.writeHead(404); res.end();
}).listen(9103);

// Classes virtuelles (contrat campus.yaml). u-campus et u-hom-isl sont étudiants de l'ISL.
const ETUDIANTS_ISL = ["u-campus", "u-hom-isl"];
const CLASSES_INITIALES = [
  { id: "c-reseaux", institutionId: INSTITUTION_1, nom: "Réseaux IP", anneeAcademique: "2026-2027", archivee: false, membres: ETUDIANTS_ISL, formateurs: ["u-formateur"] },
  { id: "c-archive", institutionId: INSTITUTION_1, nom: "Algorithmique", anneeAcademique: "2025-2026", archivee: true, membres: ETUDIANTS_ISL, formateurs: ["u-formateur"] },
  { id: "c-retire", institutionId: INSTITUTION_1, nom: "Compilation", anneeAcademique: "2026-2027", archivee: false, membres: [], formateurs: [] },
  { id: "c-ensp", institutionId: INSTITUTION_2, nom: "Électronique", anneeAcademique: "2026-2027", archivee: false, membres: ["u-hom-ensp"], formateurs: [] }
];
const CLASSES = [];
function classesInitiales() {
  CLASSES.length = 0;
  CLASSES.push(...CLASSES_INITIALES.map(c => ({ ...c, programmeId: c.programmeId ?? null, membres: [...c.membres], formateurs: [...c.formateurs], tuteurs: [] })));
}
classesInitiales();
const PROGRAMMES_INITIAUX = [
  { id: "33333333-cccc-4ccc-8ccc-000000000001", institutionId: INSTITUTION_1, intitule: "Licence Réseaux", annee: "2026-2027", version: 1, etat: "PUBLIE", creeLe: "2026-08-01T08:00:00Z" },
  { id: "33333333-cccc-4ccc-8ccc-000000000002", institutionId: INSTITUTION_1, intitule: "Master Sécurité", annee: "2026-2027", version: 1, etat: "BROUILLON", creeLe: "2026-08-02T08:00:00Z" }
];
const PROGRAMMES = [], UES = [], MATIERES = [], INSCRIPTIONS = [];
let compteurCampus = 0;
const uuid = () => `44444444-dddd-4ddd-8ddd-${String(++compteurCampus).padStart(12, "0")}`;
function programmesInitiaux() {
  for (const t of [PROGRAMMES, UES, MATIERES, INSCRIPTIONS]) t.length = 0;
  PROGRAMMES.push(...PROGRAMMES_INITIAUX.map(p => ({ ...p })));
  UES.push({ id: "55555555-eeee-4eee-8eee-000000000001", programmeId: PROGRAMMES_INITIAUX[0].id, code: "RES101", intitule: "Fondamentaux des réseaux", credits: 6, creeLe: "2026-08-01T09:00:00Z" });
  MATIERES.push({ id: "66666666-ffff-4fff-8fff-000000000001", ueId: UES[0].id, formateurId: "u-formateur", intitule: "Adressage IP", coefficient: 2, creeLe: "2026-08-01T09:30:00Z" });
  INSCRIPTIONS.push({ id: "77777777-aaaa-4aaa-8aaa-000000000001", etudiantId: "u-hom-isl", programmeId: PROGRAMMES_INITIAUX[0].id, dateInscription: "2026-09-01", etat: "ACTIVE", creeLe: "2026-09-01T08:00:00Z" });
}
programmesInitiaux();
const vueProgramme = p => ({ id: p.id, intitule: p.intitule, annee: p.annee, version: p.version, etat: p.etat, creeLe: p.creeLe });
const vueUe = u => ({ ...u });
const corpsExact = (corps, requis, facultatifs = []) =>
  requis.every(k => k in corps) && Object.keys(corps).every(k => requis.includes(k) || facultatifs.includes(k));
/**
 * Programmes, UE, matières, inscriptions (ProgrammeService, InscriptionService). Les matières sont
 * sous /api/campus/ues/{ueId}/matieres, comme le code de M4 (le contrat dit /programmes/ues/…).
 * true : réponse envoyée.
 */
async function routeProgrammes(req, res, chemin, institution, sub, admin, erreurApi) {
  const repondre = (code, corps) => { json(res, code, corps); return true; };
  const refuser = (status, code, message) => { erreurApi(status, code, message); return true; };
  const ecart = (corps) => { violations.push({ chemin: req.url, contrat: "campus.yaml", corps }); return refuser(400, "REQUETE_INVALIDE", "Corps non conforme."); };
  const pageDe = elements => repondre(200, { elements, page: 0, taille: 100, total: elements.length, pages: 1 });
  const programmeDe = id => PROGRAMMES.find(p => p.id === id && p.institutionId === institution);
  if (chemin === "/api/campus/programmes/ues" || chemin.startsWith("/api/campus/programmes/ues/")) {
    violations.push({ chemin: req.url, raison: "route du contrat absente du code de M4 : /api/campus/ues/{ueId}/matieres" });
    return refuser(404, "RESSOURCE_INTROUVABLE", "Introuvable.");
  }
  if (chemin === "/api/campus/programmes" && req.method === "GET") {
    return pageDe(PROGRAMMES.filter(p => p.institutionId === institution && (admin || rolesDans(sub, institution).includes("FORMATEUR") || p.etat === "PUBLIE")).map(vueProgramme));
  }
  if (chemin === "/api/campus/programmes" && req.method === "POST") {
    if (!admin) return refuser(403, "ACCES_REFUSE", "Réservé à l'administrateur.");
    const corps = enJson(await lireBrut(req));
    if (!corpsExact(corps, ["intitule", "annee"]) || typeof corps.intitule !== "string" || !corps.intitule.trim() || corps.intitule.length > 255
      || typeof corps.annee !== "string" || !corps.annee.trim() || corps.annee.length > 50) return ecart(corps);
    const p = { id: uuid(), institutionId: institution, intitule: corps.intitule, annee: corps.annee, version: 1, etat: "BROUILLON", creeLe: new Date().toISOString() };
    PROGRAMMES.push(p);
    return repondre(201, vueProgramme(p));
  }
  let m = chemin.match(/^\/api\/campus\/programmes\/([^/]+)(\/publication|\/ues|\/nouvelle-version)?$/);
  if (m) {
    const p = programmeDe(m[1]);
    if (!p) return refuser(404, "RESSOURCE_INTROUVABLE", "Programme introuvable.");
    if (!m[2] && req.method === "GET") return repondre(200, vueProgramme(p));
    // ProgrammeService.creerNouvelleVersion : corps facultatif, copie en brouillon des UE et matières.
    if (m[2] === "/nouvelle-version" && req.method === "POST") {
      if (!admin) return refuser(403, "ACCES_REFUSE", "Réservé à l'administrateur.");
      const corps = enJson(await lireBrut(req));
      const entree = journal.findLast(e => e.service === "api" && e.chemin === req.url);
      if (entree) entree.corps = corps;
      if (!corpsExact(corps, [], ["intitule", "annee"])
        || (corps.intitule !== undefined && (typeof corps.intitule !== "string" || !corps.intitule.trim() || corps.intitule.length > 255))
        || (corps.annee !== undefined && (typeof corps.annee !== "string" || !corps.annee.trim() || corps.annee.length > 50))) return ecart(corps);
      if (p.etat !== "PUBLIE") return refuser(422, "VERSION_RESERVEE_AU_PUBLIE", "Seul un programme publié peut faire l'objet d'une nouvelle version.");
      const origine = p.origineId ?? p.id;
      if (PROGRAMMES.some(x => (x.origineId ?? x.id) === origine && x.version === p.version + 1)) {
        return refuser(409, "VERSION_PROGRAMME_EXISTANTE", `La version ${p.version + 1} de ce programme existe déjà.`);
      }
      const copie = { id: uuid(), institutionId: institution, origineId: origine, intitule: corps.intitule?.trim() ?? p.intitule,
        annee: corps.annee?.trim() ?? p.annee, version: p.version + 1, etat: "BROUILLON", creeLe: new Date().toISOString() };
      PROGRAMMES.push(copie);
      for (const ue of UES.filter(u => u.programmeId === p.id)) {
        const ueCopie = { ...ue, id: uuid(), programmeId: copie.id, creeLe: copie.creeLe };
        UES.push(ueCopie);
        for (const x of MATIERES.filter(x => x.ueId === ue.id)) MATIERES.push({ ...x, id: uuid(), ueId: ueCopie.id, creeLe: copie.creeLe });
      }
      return repondre(201, vueProgramme(copie));
    }
    if (m[2] === "/publication" && req.method === "PATCH") {
      if (!admin) return refuser(403, "ACCES_REFUSE", "Réservé à l'administrateur.");
      if (p.etat === "PUBLIE") return refuser(422, "PROGRAMME_DEJA_PUBLIE", "Ce programme est déjà publié.");
      p.etat = "PUBLIE";
      return repondre(200, vueProgramme(p));
    }
    if (m[2] === "/ues" && req.method === "GET") return repondre(200, UES.filter(u => u.programmeId === p.id).map(vueUe));
    if (m[2] === "/ues" && req.method === "POST") {
      if (!admin) return refuser(403, "ACCES_REFUSE", "Réservé à l'administrateur.");
      const corps = enJson(await lireBrut(req));
      if (!corpsExact(corps, ["code", "intitule", "credits"]) || typeof corps.code !== "string" || !corps.code.trim() || corps.code.length > 50
        || typeof corps.intitule !== "string" || !corps.intitule.trim() || !Number.isInteger(corps.credits) || corps.credits < 1) return ecart(corps);
      if (p.etat !== "BROUILLON") return refuser(422, "PROGRAMME_NON_MODIFIABLE", "Un programme publié ou archivé ne peut plus être modifié.");
      const u = { id: uuid(), programmeId: p.id, code: corps.code, intitule: corps.intitule, credits: corps.credits, creeLe: new Date().toISOString() };
      UES.push(u);
      return repondre(201, vueUe(u));
    }
  }
  m = chemin.match(/^\/api\/campus\/ues\/([^/]+)\/matieres$/);
  if (m) {
    const ue = UES.find(u => u.id === m[1] && programmeDe(u.programmeId));
    if (!ue) return refuser(404, "RESSOURCE_INTROUVABLE", "Unité d'enseignement introuvable.");
    if (req.method === "GET") return repondre(200, MATIERES.filter(x => x.ueId === ue.id));
    if (req.method === "POST") {
      if (!admin) return refuser(403, "ACCES_REFUSE", "Réservé à l'administrateur.");
      const corps = enJson(await lireBrut(req));
      if (!corpsExact(corps, ["intitule", "coefficient"], ["formateurId"]) || typeof corps.intitule !== "string" || !corps.intitule.trim()
        || typeof corps.coefficient !== "number" || corps.coefficient < 0.01 || (corps.formateurId !== undefined && typeof corps.formateurId !== "string")) return ecart(corps);
      if (programmeDe(ue.programmeId).etat !== "BROUILLON") return refuser(422, "PROGRAMME_NON_MODIFIABLE", "Un programme publié ou archivé ne peut plus être modifié.");
      if (corps.formateurId && !rolesDans(corps.formateurId, institution).includes("FORMATEUR")) {
        return refuser(422, "FORMATEUR_INVALIDE", "Le formateur affecté doit être membre de l'institution avec le rôle FORMATEUR.");
      }
      const x = { id: uuid(), ueId: ue.id, formateurId: corps.formateurId ?? null, intitule: corps.intitule, coefficient: corps.coefficient, creeLe: new Date().toISOString() };
      MATIERES.push(x);
      return repondre(201, x);
    }
  }
  if (chemin === "/api/campus/inscriptions" && req.method === "POST") {
    if (!admin) return refuser(403, "ACCES_REFUSE", "Réservé à l'administrateur.");
    const corps = enJson(await lireBrut(req));
    if (!corpsExact(corps, ["etudiantId", "programmeId"]) || typeof corps.etudiantId !== "string" || !corps.etudiantId.trim() || corps.etudiantId.length > 64) return ecart(corps);
    const p = programmeDe(corps.programmeId);
    if (!p) return refuser(404, "RESSOURCE_INTROUVABLE", "Programme introuvable.");
    if (p.etat !== "PUBLIE") return refuser(422, "PROGRAMME_NON_PUBLIE", "Impossible d'inscrire un étudiant à un programme non publié.");
    const roles = rolesDans(corps.etudiantId.trim(), institution);
    if (roles.length === 0) return refuser(422, "ETUDIANT_HORS_INSTITUTION", "Cet étudiant n'appartient pas à cette institution.");
    if (!roles.includes("ETUDIANT")) return refuser(422, "ROLE_ETUDIANT_REQUIS", "L'utilisateur ne détient pas le rôle ETUDIANT dans cette institution.");
    if (INSCRIPTIONS.some(i => i.etudiantId === corps.etudiantId.trim() && i.programmeId === p.id)) return refuser(409, "INSCRIPTION_EXISTANTE", "Cet étudiant est déjà inscrit à ce programme.");
    const i = { id: uuid(), etudiantId: corps.etudiantId.trim(), programmeId: p.id, dateInscription: new Date().toISOString().slice(0, 10), etat: "ACTIVE", creeLe: new Date().toISOString() };
    INSCRIPTIONS.push(i);
    return repondre(201, i);
  }
  m = chemin.match(/^\/api\/campus\/inscriptions\/programmes\/([^/]+)$/);
  if (m && req.method === "GET") {
    const p = programmeDe(m[1]);
    if (!p) return refuser(404, "RESSOURCE_INTROUVABLE", "Programme introuvable.");
    return pageDe(INSCRIPTIONS.filter(i => i.programmeId === p.id));
  }
  m = chemin.match(/^\/api\/campus\/inscriptions\/([^/]+)\/etat$/);
  if (m && req.method === "PATCH") {
    if (!admin) return refuser(403, "ACCES_REFUSE", "Réservé à l'administrateur.");
    const corps = enJson(await lireBrut(req));
    if (!corpsExact(corps, ["etat"]) || !["ACTIVE", "SUSPENDUE", "ANNULEE"].includes(corps.etat)) return ecart(corps);
    const i = INSCRIPTIONS.find(x => x.id === m[1] && programmeDe(x.programmeId));
    if (!i) return refuser(404, "RESSOURCE_INTROUVABLE", "Inscription introuvable.");
    const permises = { ACTIVE: ["SUSPENDUE", "ANNULEE"], SUSPENDUE: ["ACTIVE", "ANNULEE"], ANNULEE: [] }[i.etat];
    if (!permises.includes(corps.etat)) return refuser(422, "TRANSITION_INSCRIPTION_INVALIDE", `Transition interdite de ${i.etat} vers ${corps.etat}.`);
    i.etat = corps.etat;
    if (corps.etat === "ANNULEE") for (const c of CLASSES) if (c.programmeId === i.programmeId) c.membres = c.membres.filter(u => u !== i.etudiantId);
    return repondre(200, i);
  }
  return false;
}
/** Rôles dans chaque institution, comme GET /api/moi et AutorisationsCampus. */
const ROLES_INSTITUTIONS = {
  "u-public": [],
  "u-campus": [{ institutionId: INSTITUTION_1, roles: ["ETUDIANT"] }],
  "u-admin": [{ institutionId: INSTITUTION_1, roles: ["ADMINISTRATEUR"] }],
  "u-formateur": [{ institutionId: INSTITUTION_1, roles: ["FORMATEUR"] }],
  "u-multi": [{ institutionId: INSTITUTION_1, roles: ["FORMATEUR"] }, { institutionId: INSTITUTION_2, roles: ["ADMINISTRATEUR"] }],
  "u-hom-isl": [{ institutionId: INSTITUTION_1, roles: ["ETUDIANT"] }],
  "u-hom-ensp": [{ institutionId: INSTITUTION_2, roles: ["ADMINISTRATEUR"] }],
  "u-etu-ensp": [{ institutionId: INSTITUTION_2, roles: ["ETUDIANT"] }]
};
const rolesDans = (sub, institution) => (ROLES_INSTITUTIONS[sub] ?? []).find(i => i.institutionId === institution)?.roles ?? [];

const vueClasse = c => ({ id: c.id, nom: c.nom, anneeAcademique: c.anneeAcademique, archivee: c.archivee, programmeId: c.programmeId, matiereId: null, creeLe: c.creeLe ?? "2026-09-01T08:00:00Z" });
const RESSOURCES_INITIALES = [
  { id: "r-1", classeId: "c-reseaux", titre: "Adressage IPv4", type: "FICHE_DE_COURS", etat: "PUBLIEE", version: 1, echeance: null, fichierId: "f-1", creeLe: "2026-12-01T08:00:00Z" },
  { id: "r-2", classeId: "c-reseaux", titre: "TD 3 : sous-réseaux", type: "TD", etat: "PUBLIEE", version: 2, echeance: "2026-12-20", fichierId: "f-2", creeLe: "2026-12-05T08:00:00Z" },
  { id: "r-3", classeId: "c-reseaux", titre: "Brouillon du formateur", type: "QUIZ", etat: "BROUILLON", version: 1, echeance: null, fichierId: null, creeLe: "2026-12-06T08:00:00Z" }
];
const RESSOURCES = [];
function ressourcesInitiales() { RESSOURCES.length = 0; RESSOURCES.push(...RESSOURCES_INITIALES.map(r => ({ ...r }))); }
ressourcesInitiales();
const TYPES_RESSOURCE = ["FICHE_DE_COURS", "TD", "QUIZ"];
/** Corps de CreerRessourceRequete (campus.yaml) : titre et type requis, échéance au format date. */
function ecartRessource(corps) {
  const permis = ["titre", "type", "echeance", "fichierId"];
  if (Object.keys(corps).some(k => !permis.includes(k))) return "champ hors contrat";
  if (typeof corps.titre !== "string" || !corps.titre.trim() || corps.titre.length > 255) return "titre";
  if (!TYPES_RESSOURCE.includes(corps.type)) return "type";
  if (corps.echeance !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(corps.echeance)) return "echeance";
  return null;
}

const CHAMPS_ROLE = { FORMATEUR: "formateurs", ETUDIANT: "membres", TUTEUR: "tuteurs" };
const membresDe = c => Object.entries(CHAMPS_ROLE).flatMap(([role, champ]) =>
  c[champ].map(u => ({ id: `m-${c.id}-${role}-${u}`, classeId: c.id, utilisateurId: u, role, creeLe: "2026-09-01T08:00:00Z" })));
/** Corps de CreerClasseRequete (campus.yaml) : nom et année requis, programme facultatif. */
function ecartClasse(corps) {
  const permis = ["nom", "anneeAcademique", "programmeId", "matiereId"];
  if (Object.keys(corps).some(k => !permis.includes(k))) return "champ hors contrat";
  if (typeof corps.nom !== "string" || !corps.nom.trim() || corps.nom.length > 255) return "nom";
  if (typeof corps.anneeAcademique !== "string" || !corps.anneeAcademique.trim() || corps.anneeAcademique.length > 50) return "anneeAcademique";
  if (corps.programmeId !== undefined && !/^[0-9a-f-]{36}$/.test(corps.programmeId)) return "programmeId";
  return null;
}
/** Routes réservées à l'administrateur, avec les refus de ClasseVirtuelleService. true : réponse envoyée ; undefined : route suivante. */
async function routeAdministrateur(req, res, c, sous, membreId, erreurApi) {
  if (sous === "archivage" && req.method === "PATCH") { c.archivee = true; json(res, 200, vueClasse(c)); return true; }
  if (sous === "membres" && !membreId && req.method === "POST") {
    const corps = enJson(await lireBrut(req));
    if (Object.keys(corps).sort().join(",") !== "role,utilisateurId" || !CHAMPS_ROLE[corps.role] || typeof corps.utilisateurId !== "string" || corps.utilisateurId.length > 64) {
      violations.push({ chemin: req.url, contrat: "campus.yaml", corps }); erreurApi(400, "REQUETE_INVALIDE", "Corps non conforme."); return true;
    }
    if (c.archivee) { erreurApi(422, "CLASSE_ARCHIVEE", "Impossible d'ajouter un membre à une classe archivée."); return true; }
    const roles = rolesDans(corps.utilisateurId.trim(), c.institutionId);
    if (roles.length === 0) { erreurApi(422, "UTILISATEUR_HORS_INSTITUTION", "L'utilisateur n'appartient pas à cette institution."); return true; }
    const attendu = corps.role === "FORMATEUR" ? "FORMATEUR" : "ETUDIANT";
    if (!roles.includes(attendu)) { erreurApi(422, "ROLE_CAMPUS_INCOMPATIBLE", `L'utilisateur ne possède pas le rôle ${attendu} dans l'institution.`); return true; }
    if (corps.role !== "FORMATEUR" && c.programmeId
      && !INSCRIPTIONS.some(i => i.etudiantId === corps.utilisateurId.trim() && i.programmeId === c.programmeId && i.etat === "ACTIVE")) {
      erreurApi(422, "ETUDIANT_NON_INSCRIT", "L'étudiant doit avoir une inscription active au programme de la classe."); return true;
    }
    const liste = c[CHAMPS_ROLE[corps.role]];
    if (liste.includes(corps.utilisateurId.trim())) { erreurApi(409, "MEMBRE_EXISTANT", "Cet utilisateur possède déjà ce rôle dans la classe."); return true; }
    liste.push(corps.utilisateurId.trim());
    json(res, 201, membresDe(c).find(m => m.utilisateurId === corps.utilisateurId.trim() && m.role === corps.role));
    return true;
  }
  if (sous === "membres" && membreId && req.method === "DELETE") {
    const membre = membresDe(c).find(m => m.id === membreId);
    if (membre) { const liste = c[CHAMPS_ROLE[membre.role]]; liste.splice(liste.indexOf(membre.utilisateurId), 1); }
    res.writeHead(204); res.end(); return true;
  }
  return undefined;
}

// ------------------------------------------------------------------ catalogue public (catalogue.yaml, vente.yaml)
const COURS_OHADA = "88888888-0000-4000-8000-000000000001";
const COURS_PYTHON = "88888888-0000-4000-8000-000000000002";
const COURS_SANS_PRIX = "88888888-0000-4000-8000-000000000003";
const UNITE_APERCU = "99999999-0000-4000-8000-000000000001";
const UNITE_PAYANTE = "99999999-0000-4000-8000-000000000002";
const UNITE_LIEN = "99999999-0000-4000-8000-000000000003";
const FORMATIONS = [
  { id: COURS_OHADA, diffusion: "PUBLIC_PAYANT", version: 2, titre: "Comptabilité OHADA pour les PME", description: "Tenir la comptabilité d'une petite entreprise selon le SYSCOHADA révisé.", langue: "fr", categorie: "Gestion", niveau: "DEBUTANT", publieeLe: "2026-12-20T08:00:00Z" },
  { id: COURS_PYTHON, diffusion: "PUBLIC_GRATUIT", version: 1, titre: "Python pour l'analyse de données", description: "Pandas, graphiques et premiers modèles.", langue: "fr", categorie: "Informatique", niveau: "INTERMEDIAIRE", publieeLe: "2026-12-18T08:00:00Z" },
  { id: COURS_SANS_PRIX, diffusion: "PUBLIC_PAYANT", version: 1, titre: "Business English", description: "Meetings, e-mails and negotiation.", langue: "en", categorie: "Langues", niveau: "AVANCE", publieeLe: "2026-12-15T08:00:00Z" },
  // De quoi remplir deux pages de 12 dans « Informatique ».
  ...Array.from({ length: 12 }, (_, i) => ({
    id: `88888888-0000-4000-8000-${String(100 + i).padStart(12, "0")}`, diffusion: "PUBLIC_GRATUIT", version: 1,
    titre: `Réseaux, module ${i + 1}`, description: "Série d'initiation aux réseaux.", langue: "fr", categorie: "Informatique",
    niveau: "DEBUTANT", publieeLe: `2026-11-${String(28 - i).padStart(2, "0")}T08:00:00Z`
  }))
];
const FICHES = {
  [COURS_OHADA]: [
    { id: "s-1", titre: "Les bases", ordre: 1, unites: [
      { id: UNITE_APERCU, titre: "Qu'est-ce que le SYSCOHADA ?", ordre: 1, type: "TEXTE", obligatoire: true, apercu: true, nombreElements: null },
      { id: UNITE_PAYANTE, titre: "Le plan de comptes", ordre: 2, type: "VIDEO", obligatoire: true, apercu: false, nombreElements: null }
    ] },
    { id: "s-2", titre: "Pour aller plus loin", ordre: 2, unites: [
      { id: UNITE_LIEN, titre: "Ressources officielles", ordre: 1, type: "LIEN", obligatoire: false, apercu: true, nombreElements: null },
      { id: "99999999-0000-4000-8000-000000000004", titre: "Quiz final", ordre: 2, type: "QUIZ", obligatoire: true, apercu: false, nombreElements: 10 }
    ] }
  ]
};
const APERCUS = {
  [UNITE_APERCU]: { titre: "Qu'est-ce que le SYSCOHADA ?", type: "TEXTE", texte: "Le Système comptable OHADA s'applique dans les dix-sept États membres.", url: null, lienLecture: null },
  [UNITE_LIEN]: { titre: "Ressources officielles", type: "LIEN", texte: null, url: "https://www.ohada.org/", lienLecture: null }
};
const OFFRES = {
  [COURS_OHADA]: { coursId: COURS_OHADA, vendeurId: "u-vendeur", enVente: true, version: 2, prixComplet: 15000, sommePrixBase: 18000, modeVente: "MIXTE", apercus: [UNITE_APERCU, UNITE_LIEN], unites: [], majLe: "2026-12-20T08:00:00Z" },
  [COURS_SANS_PRIX]: { coursId: COURS_SANS_PRIX, vendeurId: "u-vendeur", enVente: false, version: 1, prixComplet: null, sommePrixBase: null, modeVente: null, apercus: [], unites: [], majLe: null }
};
const sansAccents = v => v.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");
/** Routes publiques, sans jeton (security: []). true : réponse envoyée. */
function routePublique(req, res, erreurApi) {
  const url = new URL(req.url, "http://api");
  const ecart = raison => { violations.push({ chemin: req.url, contrat: "catalogue.yaml", raison }); erreurApi(400, "REQUETE_INVALIDE", raison); return true; };
  if (req.headers.authorization) violations.push({ chemin: req.url, raison: "jeton envoyé à une route publique" });
  if (url.pathname === "/api/public/catalogue/cours") {
    const p = url.searchParams;
    const permis = ["q", "langue", "diffusion", "categorie", "niveau", "auteur", "page", "taille"];
    if ([...p.keys()].some(k => !permis.includes(k))) return ecart("paramètre hors contrat");
    if (p.has("niveau") && !["DEBUTANT", "INTERMEDIAIRE", "AVANCE"].includes(p.get("niveau"))) return ecart("niveau");
    if (p.has("diffusion") && !["PUBLIC_GRATUIT", "PUBLIC_PAYANT"].includes(p.get("diffusion"))) return ecart("diffusion");
    if (p.has("langue") && !/^[a-z]{2}$/.test(p.get("langue"))) return ecart("langue");
    if ((p.get("q") ?? "").length > 200) return ecart("q");
    const mots = sansAccents(p.get("q") ?? "").split(/\s+/).filter(Boolean);
    const trouvees = FORMATIONS.filter(f => {
      const texte = sansAccents(`${f.titre} ${f.description} ${f.categorie ?? ""}`);
      return mots.every(m => texte.includes(m))
        && (!p.get("categorie") || sansAccents(f.categorie ?? "") === sansAccents(p.get("categorie")))
        && (!p.get("niveau") || f.niveau === p.get("niveau"))
        && (!p.get("langue") || f.langue === p.get("langue"))
        && (!p.get("diffusion") || f.diffusion === p.get("diffusion"));
    }).sort((a, b) => b.publieeLe.localeCompare(a.publieeLe));
    const page = Number(p.get("page") ?? 0), taille = Number(p.get("taille") ?? 20);
    json(res, 200, { elements: trouvees.slice(page * taille, page * taille + taille), page, taille, total: trouvees.length, pages: Math.ceil(trouvees.length / taille) });
    return true;
  }
  if (url.pathname === "/api/public/catalogue/categories") {
    const n = {};
    for (const f of FORMATIONS) n[f.categorie] = (n[f.categorie] ?? 0) + 1;
    json(res, 200, Object.entries(n).map(([categorie, formations]) => ({ categorie, formations })).sort((a, b) => b.formations - a.formations));
    return true;
  }
  let m = url.pathname.match(/^\/api\/public\/catalogue\/cours\/([^/]+)(?:\/unites\/([^/]+)\/apercu)?$/);
  if (m) {
    const f = FORMATIONS.find(x => x.id === m[1]);
    if (!f) { erreurApi(404, "RESSOURCE_INTROUVABLE", "Cours introuvable."); return true; }
    if (!m[2]) { json(res, 200, { ...f, sections: FICHES[f.id] ?? [] }); return true; }
    const a = APERCUS[m[2]];
    if (!a || !(FICHES[f.id] ?? []).some(s => s.unites.some(u => u.id === m[2] && u.apercu))) { erreurApi(404, "RESSOURCE_INTROUVABLE", "Aperçu introuvable."); return true; }
    json(res, 200, { uniteId: m[2], ...a });
    return true;
  }
  m = url.pathname.match(/^\/api\/public\/vente\/cours\/([^/]+)\/offre$/);
  if (m) {
    if (!OFFRES[m[1]]) { erreurApi(404, "COURS_INTROUVABLE", "Cours introuvable."); return true; }
    json(res, 200, OFFRES[m[1]]);
    return true;
  }
  erreurApi(404, "RESSOURCE_INTROUVABLE", "Introuvable.");
  return true;
}

// ------------------------------------------------------------------ fausse API (contrat socle.yaml)
http.createServer(async (req, res) => {
  const auth = req.headers.authorization ?? "";
  journal.push({ service: "api", chemin: req.url, institution: req.headers["x-institution-id"] ?? null, jeton: auth.startsWith("Bearer "), tailleJeton: auth.startsWith("Bearer ") ? auth.length - 7 : 0, organisation: contenuJeton(req).organizationId ?? null });
  const archive = /^\/api\/public\/comptes\/exports\/([0-9a-f-]{36})\/archive\?expire=(\d+)&signature=([\w-]+)$/.exec(req.url);
  if (archive) {
    if (auth) violations.push({ chemin: req.url, raison: "jeton envoyé au lien signé" });
    const e = [...exportsDonnees.values()].flat().find(x => x.id === archive[1]);
    if (!e || e.etat !== "PRET" || archive[3] !== `sig-${e.id}`) return json(res, 404, { status: 404, code: "RESSOURCE_INTROUVABLE", message: "Lien invalide." });
    const contenu = Buffer.from("PK\u0003\u0004 archive de test " + e.id);
    res.writeHead(200, { "content-type": "application/zip", "content-length": String(contenu.length), "content-disposition": 'attachment; filename="mes-donnees-teaching-education.zip"' });
    return void res.end(contenu);
  }
  if (req.url.startsWith("/api/public/")) {
    const erreurPublique = (status, code, message) => json(res, status, { success: false, status, error: code, code, message, timestamp: new Date().toISOString() });
    return void routePublique(req, res, erreurPublique);
  }
  let sub = null;
  try { sub = JSON.parse(Buffer.from(auth.split(".")[1] ?? "", "base64url").toString()).sub; } catch { /* jeton absent */ }
  if (!sub) return json(res, 401, { success: false, status: 401, error: "Unauthorized", code: "NON_AUTHENTIFIE", message: "Jeton absent.", timestamp: new Date().toISOString() });
  const erreurApi = (status, code, message) => json(res, status, { success: false, status, error: code, code, message, timestamp: new Date().toISOString() });
  // Comme CompteSupprimeFilter (module comptes) et SuspensionFilter (M9) : toute route refusée.
  if (comptesFermes.has(sub)) return erreurApi(403, comptesFermes.get(sub), "Compte fermé.");
  if (req.method === "GET" && pannes.some(p => req.url.startsWith(p))) return erreurApi(503, "SERVICE_INDISPONIBLE", "Service indisponible.");
  if (req.url.startsWith("/api/comptes/")) {
    if (!COMPTES_PUBLICS.has(sub)) return erreurApi(403, "COMPTE_CAMPUS", "Réservé aux comptes publics.");
    if (req.url === "/api/comptes/moi" && req.method === "GET") {
      const dernier = consentements.get(sub) ?? null;
      return json(res, 200, { id: sub, email: `${sub}@exemple.cm`, consentementRequis: dernier?.version !== POLITIQUE.version, politiqueEnVigueur: POLITIQUE, dernierConsentement: dernier, suppression: suppressions.get(sub) ?? null });
    }
    const chemin = req.url.split("?")[0];
    if (chemin === "/api/comptes/moi/exports" && req.method === "POST") {
      if ((await lireBrut(req)).length) { violations.push({ chemin, contrat: "comptes.yaml", raison: "corps inattendu" }); }
      const liste = exportsDe(sub);
      if (liste.some(e => e.etat === "EN_PREPARATION")) return erreurApi(409, "EXPORT_EN_COURS", "Export déjà en préparation.");
      const e = { id: randomUUID(), etat: "EN_PREPARATION", demandeLe: new Date().toISOString(), pretLe: null, disponibleJusquAu: null, tailleOctets: null };
      exportsDonnees.set(sub, [e, ...liste]);
      return json(res, 202, e);
    }
    if (chemin === "/api/comptes/moi/exports" && req.method === "GET") {
      const p = new URL(req.url, "http://api").searchParams;
      if ([...p.keys()].some(k => !["page", "taille"].includes(k))) violations.push({ chemin: req.url, contrat: "comptes.yaml", raison: "paramètre hors contrat" });
      const taille = Number(p.get("taille") ?? 20);
      const liste = exportsDe(sub).map(e => { const copie = { ...e }; delete copie.figee; return copie; });
      return json(res, 200, { elements: liste.slice(0, taille), page: 0, taille, total: liste.length, pages: 1 });
    }
    const lien = /^\/api\/comptes\/moi\/exports\/([^/]+)\/lien$/.exec(chemin);
    if (lien && req.method === "GET") {
      const e = exportsDe(sub).find(x => x.id === lien[1]);
      if (!e) return erreurApi(404, "RESSOURCE_INTROUVABLE", "Export introuvable.");
      if (e.etat === "EN_PREPARATION") return erreurApi(409, "EXPORT_NON_PRET", "Pas encore prête.");
      if (e.etat === "ECHEC") return erreurApi(409, "EXPORT_ECHEC", "Échec.");
      if (e.etat === "EXPIRE") return erreurApi(410, "EXPORT_EXPIRE", "Expirée.");
      const expire = Math.floor(Date.now() / 1000) + 900;
      return json(res, 200, { url: `http://localhost:9102/api/public/comptes/exports/${e.id}/archive?expire=${expire}&signature=sig-${e.id}`, expireLe: new Date(expire * 1000).toISOString() });
    }
    if (req.url === "/api/comptes/moi/suppression" && req.method === "POST") {
      const corps = enJson(await lireBrut(req));
      if (Object.keys(corps).join(",") !== "confirmation") {
        violations.push({ chemin: req.url, contrat: "comptes.yaml", corps }); return erreurApi(400, "REQUETE_INVALIDE", "Corps non conforme.");
      }
      if (corps.confirmation !== "SUPPRIMER") return erreurApi(400, "CONFIRMATION_INVALIDE", "Confirmation incorrecte.");
      const existante = suppressions.get(sub);
      if (existante) return json(res, 202, existante);
      const maintenant = new Date().toISOString();
      if (VERSEMENT_EN_COURS.has(sub)) {
        const d = { etat: "DIFFEREE", motif: "VERSEMENT_EN_COURS", demandeeLe: maintenant, effectueeLe: null };
        suppressions.set(sub, d);
        return json(res, 202, d);
      }
      // Comme CompteSupprimeFilter : toute requête suivante de ce compte reçoit 403 COMPTE_SUPPRIME.
      comptesFermes.set(sub, "COMPTE_SUPPRIME");
      return json(res, 200, { etat: "EFFECTUEE", motif: null, demandeeLe: maintenant, effectueeLe: maintenant });
    }
    if (req.url === "/api/comptes/moi/consentements" && req.method === "POST") {
      const corps = enJson(await lireBrut(req));
      const cles = Object.keys(corps).sort().join(",");
      if (cles !== "document,version" || corps.document !== "POLITIQUE_CONFIDENTIALITE") {
        violations.push({ chemin: req.url, contrat: "comptes.yaml", corps }); return erreurApi(400, "REQUETE_INVALIDE", "Corps non conforme.");
      }
      if (corps.version !== POLITIQUE.version) return erreurApi(409, "POLITIQUE_PERIMEE", "Version périmée.");
      const existant = consentements.get(sub);
      if (existant?.version === corps.version) return json(res, 200, existant);
      const c = { id: `c-${consentements.size + 1}`, document: corps.document, version: corps.version, accepteLe: new Date().toISOString() };
      consentements.set(sub, c);
      return json(res, 201, c);
    }
  }
  if (req.url.startsWith("/api/campus/")) {
    // Contrat campus.yaml (M4) : institution obligatoire, filtrage par membre comme ClasseVirtuelleService.
    const institution = req.headers["x-institution-id"];
    if (!institution) return erreurApi(400, "INSTITUTION_REQUISE", "En-tête X-Institution-Id requis.");
    const chemin = req.url.split("?")[0];
    const page = elements => json(res, 200, { elements, page: 0, taille: 100, total: elements.length, pages: 1 });
    const admin = rolesDans(sub, institution).includes("ADMINISTRATEUR");
    if (await routeProgrammes(req, res, chemin, institution, sub, admin, erreurApi)) return;
    if (chemin === "/api/campus/classes" && req.method === "GET") {
      // L'administrateur voit toutes les classes de l'institution (ClasseVirtuelleService.listerClasses).
      return page(CLASSES.filter(c => c.institutionId === institution && (admin || c.membres.includes(sub) || c.formateurs.includes(sub))).map(vueClasse));
    }
    if (chemin === "/api/campus/classes" && req.method === "POST") {
      if (!admin) return erreurApi(403, "ACCES_REFUSE", "Réservé à l'administrateur.");
      const corps = enJson(await lireBrut(req));
      const ecart = ecartClasse(corps);
      if (ecart) { violations.push({ chemin: req.url, contrat: "campus.yaml", corps, ecart }); return erreurApi(400, "REQUETE_INVALIDE", "Corps non conforme."); }
      if (corps.programmeId) {
        const p = PROGRAMMES.find(x => x.id === corps.programmeId && x.institutionId === institution);
        if (!p) return erreurApi(422, "PROGRAMME_INTROUVABLE", "Le programme rattaché n'existe pas dans cette institution.");
        if (p.etat !== "PUBLIE") return erreurApi(422, "PROGRAMME_NON_PUBLIE", "Une classe virtuelle ne peut être rattachée qu'à un programme publié.");
      }
      const c = { id: `c-${CLASSES.length + 1}-${Date.now()}`, institutionId: institution, nom: corps.nom, anneeAcademique: corps.anneeAcademique, archivee: false, programmeId: corps.programmeId ?? null, membres: [], formateurs: [], tuteurs: [], creeLe: new Date().toISOString() };
      CLASSES.push(c);
      return json(res, 201, vueClasse(c));
    }
    // Comme ClasseVirtuelleService et RessourceClasseService : 404 hors institution, 403 hors classe ;
    // le formateur affecté voit toutes les ressources et les modifie, l'étudiant ne voit que les publiées.
    const m = chemin.match(/^\/api\/campus\/classes\/([^/]+)(?:\/(ressources|membres|archivage)(?:\/([^/]+)(\/publication)?)?)?$/);
    if (m) {
      const [, classeId, sous, ressourceId, publication] = m;
      const c = CLASSES.find(x => x.id === classeId && x.institutionId === institution);
      if (!c) return erreurApi(404, "RESSOURCE_INTROUVABLE", "Classe introuvable.");
      if (admin) {
        if (await routeAdministrateur(req, res, c, sous, ressourceId, erreurApi)) return;
      }
      const formateur = c.formateurs.includes(sub);
      if (!admin && !formateur && !c.membres.includes(sub)) return erreurApi(403, "ACCES_REFUSE", "Vous n'êtes pas affecté ou membre de cette classe virtuelle.");
      if (!sous && req.method === "GET") return json(res, 200, vueClasse(c));
      if (sous === "membres" && !ressourceId && req.method === "GET") return json(res, 200, membresDe(c));
      if (sous === "ressources" && !ressourceId && req.method === "GET") {
        return page(RESSOURCES.filter(r => r.classeId === c.id && (formateur || r.etat === "PUBLIEE")));
      }
      if (sous === "ressources") {
        if (!formateur) return erreurApi(403, "ACCES_REFUSE", "Vous n'êtes pas affecté comme formateur sur cette classe.");
        if (!ressourceId && req.method === "POST") {
          const corps = enJson(await lireBrut(req));
          const ecart = ecartRessource(corps);
          if (ecart) { violations.push({ chemin: req.url, contrat: "campus.yaml", corps, ecart }); return erreurApi(400, "REQUETE_INVALIDE", "Corps non conforme."); }
          const r = { id: `r-${RESSOURCES.length + 1}-${Date.now()}`, classeId: c.id, titre: corps.titre, type: corps.type, etat: "BROUILLON", version: 1, echeance: corps.echeance ?? null, fichierId: corps.fichierId ?? null, creeLe: new Date().toISOString() };
          RESSOURCES.push(r);
          return json(res, 201, r);
        }
        const r = RESSOURCES.find(x => x.id === ressourceId && x.classeId === c.id);
        if (!r) return erreurApi(404, "RESSOURCE_INTROUVABLE", "Ressource pédagogique introuvable.");
        if (publication && req.method === "PATCH") { r.etat = "PUBLIEE"; return json(res, 200, r); }
        if (!publication && req.method === "DELETE") { RESSOURCES.splice(RESSOURCES.indexOf(r), 1); res.writeHead(204); return res.end(); }
      }
    }
  }
  // GET /api/institutions/{id} (institutions.yaml) : résumé pour un membre, dossier pour un administrateur.
  const fiche = /^\/api\/institutions\/([^/?]+)$/.exec(req.url);
  if (fiche && req.method === "GET") {
    const o = ORGANISATIONS[fiche[1]];
    const roles = rolesDans(sub, fiche[1]);
    if (!o || roles.length === 0) return erreurApi(404, "RESSOURCE_INTROUVABLE", "Institution introuvable.");
    const resume = { nom: o.nom, code: o.code, badgeVerifie: true };
    return json(res, 200, roles.includes("ADMINISTRATEUR") ? { id: fiche[1], ...resume, etat: "VERIFIEE", organisationKernelId: o.organizationId } : resume);
  }
  if (req.url === "/api/moi") {
    const institutions = ROLES_INSTITUTIONS[sub] ?? [];
    return json(res, 200, { id: sub, email: `${sub}@exemple.cm`, nomUtilisateur: sub, institutions, rolesPlateforme: [] });
  }
  return json(res, 404, { success: false, status: 404, error: "Not Found", code: "RESSOURCE_INTROUVABLE", message: "Introuvable.", timestamp: new Date().toISOString() });
}).listen(9102);

console.log("Faux services prêts : Kernel :9101, API :9102, portail YowAuth :9103");
