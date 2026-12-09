import { NextRequest, NextResponse } from "next/server";
import { COOKIE_ACCES } from "@/session/cookies";

/**
 * BFF Kernel : le SEUL endroit où la clé API serveur est utilisée.
 *
 * Règles de sécurité (ne pas assouplir sans revue) :
 *  1. Les en-têtes envoyés au Kernel sont construits par ALLOW-LIST. On ne recopie jamais
 *     aveuglément ceux du navigateur : sinon un client peut injecter `X-Api-Key` et se faire
 *     passer pour l'application (élévation de privilèges).
 *  2. `X-Api-Key` / `X-Client-Id` proviennent EXCLUSIVEMENT de l'environnement serveur.
 *  3. Les chemins atteignables sont restreints (`KERNEL_ALLOWED_PATH_PREFIXES`) : sans cela le
 *     navigateur peut viser n'importe quel endpoint Kernel — y compris d'administration — avec
 *     les identifiants du serveur.
 */

/** En-têtes de la requête navigateur qu'on accepte de relayer au Kernel. */
const FORWARDABLE_REQUEST_HEADERS = [
  "accept",
  "accept-language",
  "content-type",
  // Contexte métier : le Kernel les revalide contre la session signée.
  "x-organization-id",
  "x-agency-id"
];

/** En-têtes de réponse à ne jamais renvoyer tels quels au navigateur. */
const STRIPPED_RESPONSE_HEADERS = ["content-encoding", "content-length", "transfer-encoding", "connection"];

function kernelBaseUrl(): string {
  return (process.env.KERNEL_BASE_URL ?? "https://kernel-core.yowyob.com").replace(/\/$/, "");
}

/**
 * Périmètre par défaut : les seuls services que le navigateur appelle directement (fichiers,
 * boîte de notifications). La connexion (api/auth/) n'y est PAS : elle passe par les Server
 * Actions, pour que les jetons restent dans des cookies httpOnly. Tout le reste passe par notre
 * API, qui applique les règles métier et l'isolation des institutions.
 */
const DEFAULT_ALLOWED_PATH_PREFIXES = "api/files/,api/notifications/";

export function allowedPathPrefixes(): string[] {
  return (process.env.KERNEL_ALLOWED_PATH_PREFIXES || DEFAULT_ALLOWED_PATH_PREFIXES)
    .split(",")
    .map(prefix => prefix.trim().replace(/^\//, ""))
    .filter(Boolean);
}

/** Bloque la traversée de chemin et tout endpoint hors périmètre déclaré. */
export function isPathAllowed(suffix: string, prefixes: string[] = allowedPathPrefixes()): boolean {
  if (suffix.includes("..")) return false;
  // Liste vide (variable mal renseignée) : on refuse tout plutôt que de tout ouvrir.
  if (prefixes.length === 0) return false;
  return prefixes.some(prefix => suffix === prefix.replace(/\/$/, "") || suffix.startsWith(prefix));
}

function buildHeaders(request: NextRequest): Headers {
  const headers = new Headers();
  for (const name of FORWARDABLE_REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }

  // Identité de l'application : serveur uniquement, jamais influençable par le navigateur.
  const clientId = process.env.KERNEL_CLIENT_ID;
  const apiKey = process.env.KERNEL_API_KEY;
  if (clientId) headers.set("X-Client-Id", clientId);
  if (apiKey) headers.set("X-Api-Key", apiKey);

  // Le tenant peut venir de la session (en-tête client) mais le Kernel le revalide ; à défaut on
  // retombe sur le tenant configuré côté serveur.
  // Session utilisateur : le jeton vient du cookie httpOnly, jamais du JavaScript du navigateur.
  const jeton = request.cookies.get(COOKIE_ACCES)?.value;
  if (jeton) headers.set("Authorization", `Bearer ${jeton}`);

  const tenantId = request.headers.get("x-tenant-id") ?? process.env.KERNEL_TENANT_ID;
  if (tenantId) headers.set("X-Tenant-Id", tenantId);

  return headers;
}

export async function proxyKernelRequest(request: NextRequest, path: string[]): Promise<NextResponse> {
  const suffix = path.join("/");
  if (!isPathAllowed(suffix)) {
    return NextResponse.json(
      { success: false, message: "Chemin Kernel non autorisé par le BFF.", errorCode: "PATH_NOT_ALLOWED" },
      { status: 403 }
    );
  }

  const target = `${kernelBaseUrl()}/${suffix}${request.nextUrl.search}`;
  const body = ["GET", "HEAD"].includes(request.method) ? undefined : await request.arrayBuffer();

  const response = await fetch(target, {
    method: request.method,
    headers: buildHeaders(request),
    body,
    cache: "no-store",
    redirect: "manual"
  });

  const responseHeaders = new Headers(response.headers);
  for (const name of STRIPPED_RESPONSE_HEADERS) responseHeaders.delete(name);

  return new NextResponse(response.body, {
    status: response.status,
    headers: responseHeaders
  });
}
