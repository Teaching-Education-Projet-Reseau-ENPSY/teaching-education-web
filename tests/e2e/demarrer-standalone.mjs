// Démarre l'application comme en production (Dockerfile) : serveur standalone de `next build`,
// avec les fichiers statiques et `public/` copiés à côté, comme le fait l'image Docker.
import { spawn } from "node:child_process";
import fs from "node:fs";

const racine = new URL("../../", import.meta.url);
const standalone = new URL(".next/standalone/", racine);
if (!fs.existsSync(new URL("server.js", standalone))) {
  console.error("Serveur standalone introuvable : lancez d'abord `npm run build` (output: standalone).");
  process.exit(1);
}
fs.cpSync(new URL(".next/static/", racine), new URL(".next/static/", standalone), { recursive: true });
if (fs.existsSync(new URL("public/", racine))) fs.cpSync(new URL("public/", racine), new URL("public/", standalone), { recursive: true });

const serveur = spawn(process.execPath, ["server.js"], { cwd: standalone, stdio: "inherit", env: { ...process.env, NODE_ENV: "production" } });
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => serveur.kill(signal));
serveur.on("exit", code => process.exit(code ?? 0));
