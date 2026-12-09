// Faux Kernel (port 9101) et fausse API teaching-education-api (port 9102) pour les tests de bout
// en bout. Le faux Kernel REFUSE (400) tout corps qui ne respecte pas le contrat extrait de la
// spécification du Kernel (contrat-kernel-auth.json) : un écart fait échouer le parcours.
//
// Comptes de test (mot de passe « secret ») :
//   awa@exemple.cm     compte public (sans campus)
//   campus@exemple.cm  compte campus, une institution (étudiant)
//   multi@exemple.cm   compte campus, deux institutions (formateur ; administrateur)
//   bloque@exemple.cm  connexion bloquée (429)
import http from "node:http";
import fs from "node:fs";

const CONTRAT = JSON.parse(fs.readFileSync(new URL("./contrat-kernel-auth.json", import.meta.url), "utf8")).endpoints;
export const INSTITUTION_1 = "11111111-aaaa-4aaa-8aaa-000000000001";
const INSTITUTION_2 = "22222222-bbbb-4bbb-8bbb-000000000002";

const journal = [];
const violations = [];
let dureeJeton = 3600;

const b64 = o => Buffer.from(JSON.stringify(o)).toString("base64url");
const jeton = (sub, duree) => `${b64({ alg: "none" })}.${b64({ sub, email: `${sub}@exemple.cm`, preferredUsername: sub, tenantId: "t", exp: Math.floor(Date.now() / 1000) + duree })}.sig`;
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
const sujet = principal => ({ "awa@exemple.cm": "u-public", "campus@exemple.cm": "u-campus", "multi@exemple.cm": "u-multi" })[principal];

// ------------------------------------------------------------------ faux Kernel
http.createServer(async (req, res) => {
  const corps = await lire(req);
  const chemin = req.url.split("?")[0];
  // Points de contrôle des tests (hors contrat).
  if (chemin === "/_test/journal") return json(res, 200, { journal, violations });
  if (chemin === "/_test/duree-jeton") { dureeJeton = corps.secondes; return json(res, 200, {}); }
  if (chemin === "/_test/reinitialiser") { journal.length = 0; violations.length = 0; dureeJeton = 3600; return json(res, 200, {}); }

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
  if (req.url === "/api/moi") {
    const institutions = {
      "u-public": [],
      "u-campus": [{ institutionId: INSTITUTION_1, roles: ["ETUDIANT"] }],
      "u-multi": [{ institutionId: INSTITUTION_1, roles: ["FORMATEUR"] }, { institutionId: INSTITUTION_2, roles: ["ADMINISTRATEUR"] }]
    }[sub] ?? [];
    return json(res, 200, { id: sub, email: `${sub}@exemple.cm`, nomUtilisateur: sub, institutions, rolesPlateforme: [] });
  }
  return json(res, 404, { success: false, status: 404, error: "Not Found", code: "RESSOURCE_INTROUVABLE", message: "Introuvable.", timestamp: new Date().toISOString() });
}).listen(9102);

console.log("Faux services prêts : Kernel :9101, API :9102");
