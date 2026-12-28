// Extrait de la spécification OpenAPI du Kernel les schémas de requête des endpoints AUTH que le
// frontend appelle. Le faux Kernel des tests valide chaque corps reçu contre cet extrait.
//
//   node tests/e2e/extraire-contrat-kernel.mjs            (depuis https://kernel-core-dev.yowyob.com)
//   node tests/e2e/extraire-contrat-kernel.mjs api-docs.json
import fs from "node:fs";

const ENDPOINTS = [
  "/api/auth/login", "/api/auth/discover-contexts", "/api/auth/select-context", "/api/auth/refresh", "/api/auth/logout", "/api/auth/sign-up",
  "/api/auth/email-verification/request", "/api/auth/email-verification/resend", "/api/auth/email-verification/confirm",
  "/api/auth/forgot-password", "/api/auth/password-reset/issue", "/api/auth/reset-password",
  "/api/auth/change-password", "/api/users/me", "/api/auth/switch-context"
];

const source = process.argv[2];
const spec = source ? JSON.parse(fs.readFileSync(source, "utf8"))
  : await (await fetch("https://kernel-core-dev.yowyob.com/v3/api-docs")).json();

const contrat = {};
for (const chemin of ENDPOINTS) {
  const operation = spec.paths[chemin]?.post ?? spec.paths[chemin]?.get;
  const schema = operation?.requestBody?.content?.["application/json"]?.schema;
  const nom = schema?.$ref?.split("/").pop();
  const s = nom ? spec.components.schemas[nom] : null;
  contrat[chemin] = s ? { schema: nom, proprietes: Object.keys(s.properties ?? {}), obligatoires: s.required ?? [] } : { schema: null };
}
const cible = new URL("./contrat-kernel-auth.json", import.meta.url);
fs.writeFileSync(cible, JSON.stringify({ source: "kernel-core-dev.yowyob.com/v3/api-docs", extraitLe: new Date().toISOString().slice(0, 10), endpoints: contrat }, null, 2) + "\n");
console.log(`Contrat écrit dans ${cible.pathname}`);
