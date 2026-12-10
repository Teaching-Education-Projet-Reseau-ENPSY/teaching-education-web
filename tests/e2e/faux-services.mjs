// Faux Kernel (port 9101) et fausse API teaching-education-api (port 9102) pour les tests de bout
// en bout. Le faux Kernel REFUSE (400) tout corps qui ne respecte pas le contrat extrait de la
// spécification du Kernel (contrat-kernel-auth.json) : un écart fait échouer le parcours.
//
// Comptes de test (mot de passe « secret ») :
//   awa@exemple.cm     compte public (sans campus)
//   campus@exemple.cm   compte campus de l'ISL (étudiant)            — code ISL
//   multi@exemple.cm    compte campus membre de deux institutions     — code ISL
//   homonyme@exemple.cm DEUX comptes campus, même e-mail : ISL (étudiant) et ENSP (administrateur)
//   bloque@exemple.cm  connexion bloquée (429)
//   nouveau@exemple.cm compte public SANS consentement enregistré (contrat comptes.yaml)
//   autre@exemple.cm   autre compte public SANS consentement (ordinateur partagé)
import http from "node:http";
import fs from "node:fs";

const CONTRAT = JSON.parse(fs.readFileSync(new URL("./contrat-kernel-auth.json", import.meta.url), "utf8")).endpoints;
export const INSTITUTION_1 = "11111111-aaaa-4aaa-8aaa-000000000001";
const INSTITUTION_2 = "22222222-bbbb-4bbb-8bbb-000000000002";

const journal = [];
const violations = [];
let dureeJeton = 3600;
// Module comptes (contrat comptes.yaml) : politique en vigueur et consentements enregistrés.
const POLITIQUE = { version: "2026-12", enVigueurDepuis: "2026-12-01" };
const COMPTES_PUBLICS = new Set(["u-public", "u-nouveau", "u-autre"]);
const consentements = new Map();
const consentementsInitiaux = () => { consentements.clear(); consentements.set("u-public", { id: "c-1", document: "POLITIQUE_CONFIDENTIALITE", version: POLITIQUE.version, accepteLe: "2026-12-02T10:00:00Z" }); };
consentementsInitiaux();

const b64 = o => Buffer.from(JSON.stringify(o)).toString("base64url");
// Le jeton porte l'e-mail réel du compte, comme celui du Kernel (claim email).
const EMAILS = { "u-public": "awa@exemple.cm", "u-nouveau": "nouveau@exemple.cm", "u-autre": "autre@exemple.cm", "u-campus": "campus@exemple.cm", "u-multi": "multi@exemple.cm", "u-hom-isl": "homonyme@exemple.cm", "u-hom-ensp": "homonyme@exemple.cm" };
const jeton = (sub, duree) => `${b64({ alg: "none" })}.${b64({ sub, email: EMAILS[sub] ?? `${sub}@exemple.cm`, preferredUsername: sub, tenantId: "t", exp: Math.floor(Date.now() / 1000) + duree })}.sig`;
const lire = req => new Promise(r => { let d = ""; req.on("data", c => (d += c)); req.on("end", () => { try { r(d ? JSON.parse(d) : {}); } catch { r({}); } }); });
const json = (res, code, corps) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(corps)); };
const ok = (res, data) => json(res, 200, { success: true, data });
const ko = (res, code, message = "", errorCode = null) => json(res, code, { success: false, message, errorCode });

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
/** Comptes du Kernel par identifiant : un contexte par compte, avec ses organisations. */
const ORG = { ISL: { organizationId: "org-isl", organizationCode: "ISL" }, ENSP: { organizationId: "org-ensp", organizationCode: "ENSP" } };
const CONTEXTES = {
  "awa@exemple.cm": [{ contextId: "c-awa", sub: "u-public", organizations: [] }],
  "nouveau@exemple.cm": [{ contextId: "c-nouveau", sub: "u-nouveau", organizations: [] }],
  "autre@exemple.cm": [{ contextId: "c-autre", sub: "u-autre", organizations: [] }],
  "campus@exemple.cm": [{ contextId: "c-campus", sub: "u-campus", organizations: [ORG.ISL] }],
  "multi@exemple.cm": [{ contextId: "c-multi", sub: "u-multi", organizations: [ORG.ISL, ORG.ENSP] }],
  "homonyme@exemple.cm": [{ contextId: "c-hom-isl", sub: "u-hom-isl", organizations: [ORG.ISL] }, { contextId: "c-hom-ensp", sub: "u-hom-ensp", organizations: [ORG.ENSP] }]
};
const sujet = principal => ({ "autre@exemple.cm": "u-autre", "nouveau@exemple.cm": "u-nouveau", "awa@exemple.cm": "u-public", "campus@exemple.cm": "u-campus", "multi@exemple.cm": "u-multi" })[principal];

// ------------------------------------------------------------------ faux Kernel
http.createServer(async (req, res) => {
  const corps = await lire(req);
  const chemin = req.url.split("?")[0];
  // Points de contrôle des tests (hors contrat).
  if (chemin === "/_test/journal") return json(res, 200, { journal, violations });
  if (chemin === "/_test/duree-jeton") { dureeJeton = corps.secondes; return json(res, 200, {}); }
  if (chemin === "/_test/reinitialiser") { journal.length = 0; violations.length = 0; dureeJeton = 3600; consentementsInitiaux(); return json(res, 200, {}); }

  journal.push({ service: "kernel", chemin, cleApi: req.headers["x-api-key"] ?? null, tenant: req.headers["x-tenant-id"] ?? null });
  if (!req.headers["x-api-key"] || !req.headers["x-client-id"] || !req.headers["x-tenant-id"]) return ko(res, 401, "Application non identifiée");
  const ecart = ecartContrat(chemin, corps);
  if (ecart) { violations.push(ecart); return ko(res, 400, "Requête non conforme au contrat", "CONTRAT"); }

  switch (chemin) {
    case "/api/auth/login": {
      if (corps.principal === "bloque@exemple.cm") return ko(res, 429, "Trop de tentatives");
      const sub = sujet(corps.principal);
      if (!sub || corps.password !== "secret") return ko(res, 401, "Bad credentials", "INVALID_CREDENTIALS");
      return ok(res, { accessToken: jeton(sub, dureeJeton), refreshToken: `rt-${sub}`, expiresInSeconds: dureeJeton, refreshExpiresInSeconds: 86400 });
    }
    case "/api/auth/discover-contexts": {
      if (corps.principal === "bloque@exemple.cm") return ko(res, 429, "Trop de tentatives");
      const contextes = CONTEXTES[corps.principal];
      if (!contextes || corps.password !== "secret") return ko(res, 401, "Bad credentials", "INVALID_CREDENTIALS");
      return ok(res, { selectionToken: `sel:${corps.principal}`, expiresInSeconds: 300, contexts: contextes.map(c => ({ contextId: c.contextId, organizations: c.organizations })) });
    }
    case "/api/auth/select-context": {
      const contexte = (CONTEXTES[String(corps.selectionToken).replace(/^sel:/, "")] ?? []).find(c => c.contextId === corps.contextId);
      if (!contexte || (corps.organizationId && !contexte.organizations.some(o => o.organizationId === corps.organizationId))) return ko(res, 400, "Invalid selection");
      return ok(res, { accessToken: jeton(contexte.sub, dureeJeton), refreshToken: `rt-${contexte.sub}`, expiresInSeconds: dureeJeton, refreshExpiresInSeconds: 86400 });
    }
    case "/api/auth/refresh": {
      const sub = String(corps.refreshToken).replace(/^rt-/, "");
      return ok(res, { accessToken: jeton(sub, 3600), refreshToken: `rt-${sub}`, accessExpiresInSeconds: 3600, refreshExpiresInSeconds: 86400 });
    }
    case "/api/auth/logout": return ok(res, null);
    case "/api/auth/sign-up":
      return corps.email === "awa@exemple.cm" ? ko(res, 409, "Email already exists", "USER_ALREADY_EXISTS") : ok(res, { id: "nouveau" });
    case "/api/auth/email-verification/request":
    case "/api/auth/email-verification/resend": return ok(res, { deliveryMode: "EMAIL" });
    case "/api/auth/email-verification/confirm":
      return corps.verificationToken === "jeton-valide" ? ok(res, { id: "x", emailVerified: true }) : ko(res, 400, "Invalid or expired token");
    case "/api/auth/forgot-password":
      if (corps.principal === "multi@exemple.cm") return ok(res, { selectionToken: "sel", contexts: [{ contextId: "c1", username: "multi@exemple.cm", email: "multi@exemple.cm" }, { contextId: "c2", username: "ISL24-0187", email: "multi@exemple.cm" }] });
      if (corps.principal === "awa@exemple.cm") return ok(res, { selectionToken: "sel", contexts: [{ contextId: "c1", username: "awa", email: "awa@exemple.cm" }] });
      return ko(res, 404, "Not found");
    case "/api/auth/password-reset/issue": return corps.selectionToken === "sel" ? ok(res, { deliveryMode: "EMAIL" }) : ko(res, 400, "Invalid selection");
    case "/api/auth/reset-password": return corps.resetToken === "jeton-valide" ? ok(res, { id: "x" }) : ko(res, 400, "Invalid or expired token");
    case "/api/auth/change-password":
      if (!sujetDuJeton(req)) return ko(res, 401, "Unauthorized");
      if (corps.currentPassword !== "secret") return ko(res, 400, "Current password is incorrect", "INVALID_CURRENT_PASSWORD");
      if (String(corps.newPassword).includes("refuse")) return ko(res, 400, "Password does not meet the policy", "WEAK_PASSWORD");
      return ok(res, { id: sujetDuJeton(req) });
    case "/api/users/me": {
      const sub = sujetDuJeton(req);
      if (!sub) return ko(res, 401, "Unauthorized");
      return ok(res, { "u-public": { id: sub, username: "awa@exemple.cm", firstName: "Awa", lastName: "Mbarga", email: "awa@exemple.cm", emailVerified: false },
        "u-campus": { id: sub, username: "ISL24-0187", firstName: "Esther", lastName: "Ngo", email: "campus@exemple.cm", emailVerified: true } }[sub] ?? { id: sub });
    }
    default: return ko(res, 404, "Inconnu");
  }
}).listen(9101);

// ------------------------------------------------------------------ fausse API (contrat socle.yaml)
http.createServer(async (req, res) => {
  const auth = req.headers.authorization ?? "";
  journal.push({ service: "api", chemin: req.url, institution: req.headers["x-institution-id"] ?? null, jeton: auth.startsWith("Bearer ") });
  let sub = null;
  try { sub = JSON.parse(Buffer.from(auth.split(".")[1] ?? "", "base64url").toString()).sub; } catch { /* jeton absent */ }
  if (!sub) return json(res, 401, { success: false, status: 401, error: "Unauthorized", code: "NON_AUTHENTIFIE", message: "Jeton absent.", timestamp: new Date().toISOString() });
  const erreurApi = (status, code, message) => json(res, status, { success: false, status, error: code, code, message, timestamp: new Date().toISOString() });
  if (req.url.startsWith("/api/comptes/")) {
    if (!COMPTES_PUBLICS.has(sub)) return erreurApi(403, "COMPTE_CAMPUS", "Réservé aux comptes publics.");
    if (req.url === "/api/comptes/moi" && req.method === "GET") {
      const dernier = consentements.get(sub) ?? null;
      return json(res, 200, { id: sub, email: `${sub}@exemple.cm`, consentementRequis: dernier?.version !== POLITIQUE.version, politiqueEnVigueur: POLITIQUE, dernierConsentement: dernier, suppression: null });
    }
    if (req.url === "/api/comptes/moi/consentements" && req.method === "POST") {
      const corps = await lire(req);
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
  if (req.url === "/api/moi") {
    const institutions = {
      "u-public": [],
      "u-campus": [{ institutionId: INSTITUTION_1, roles: ["ETUDIANT"] }],
      "u-multi": [{ institutionId: INSTITUTION_1, roles: ["FORMATEUR"] }, { institutionId: INSTITUTION_2, roles: ["ADMINISTRATEUR"] }],
      "u-hom-isl": [{ institutionId: INSTITUTION_1, roles: ["ETUDIANT"] }],
      "u-hom-ensp": [{ institutionId: INSTITUTION_2, roles: ["ADMINISTRATEUR"] }]
    }[sub] ?? [];
    return json(res, 200, { id: sub, email: `${sub}@exemple.cm`, nomUtilisateur: sub, institutions, rolesPlateforme: [] });
  }
  return json(res, 404, { success: false, status: 404, error: "Not Found", code: "RESSOURCE_INTROUVABLE", message: "Introuvable.", timestamp: new Date().toISOString() });
}).listen(9102);

console.log("Faux services prêts : Kernel :9101, API :9102");
