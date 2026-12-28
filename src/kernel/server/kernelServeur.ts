import { z } from "zod";

/**
 * Appels au Kernel depuis le SERVEUR Next (Server Actions, proxy, route handlers).
 * La clé API reste côté serveur ; le navigateur ne voit jamais ni la clé ni les jetons.
 */

/** Enveloppe commune des réponses du Kernel ({ success, data, message, errorCode }). */
const Enveloppe = z.object({
  success: z.boolean().optional(),
  data: z.unknown().optional(),
  message: z.string().nullable().optional(),
  errorCode: z.string().nullable().optional()
});

export class ErreurKernel extends Error {
  constructor(public readonly status: number, public readonly code: string | null, message: string) {
    super(message);
  }
}

const DELAI_MS = 10_000;

export async function appelKernelServeur<T>(chemin: string, options: {
  methode?: "GET" | "POST";
  corps?: unknown;
  jeton?: string;
  /** Tenant de la session (cookie te_tenant, venu de YowAuth) ; à défaut, KERNEL_TENANT_ID. */
  tenant?: string;
  schema: z.ZodType<T>;
}): Promise<T> {
  const base = (process.env.KERNEL_BASE_URL ?? "https://kernel-core-dev.yowyob.com").replace(/\/$/, "");
  const entetes = new Headers({ Accept: "application/json" });
  if (process.env.KERNEL_CLIENT_ID) entetes.set("X-Client-Id", process.env.KERNEL_CLIENT_ID);
  if (process.env.KERNEL_API_KEY) entetes.set("X-Api-Key", process.env.KERNEL_API_KEY);
  const tenant = options.tenant || process.env.KERNEL_TENANT_ID;
  if (tenant) entetes.set("X-Tenant-Id", tenant);
  if (options.jeton) entetes.set("Authorization", `Bearer ${options.jeton}`);
  if (options.corps !== undefined) entetes.set("Content-Type", "application/json");

  let reponse: Response;
  try {
    reponse = await fetch(`${base}${chemin}`, {
      method: options.methode ?? "POST",
      headers: entetes,
      body: options.corps === undefined ? undefined : JSON.stringify(options.corps),
      cache: "no-store",
      signal: AbortSignal.timeout(DELAI_MS)
    });
  } catch {
    throw new ErreurKernel(503, "KERNEL_INJOIGNABLE", "Le service d'authentification ne répond pas.");
  }

  const brut: unknown = await reponse.json().catch(() => ({}));
  const enveloppe = Enveloppe.safeParse(brut);
  const message = enveloppe.success ? enveloppe.data.message ?? "" : "";
  const code = enveloppe.success ? enveloppe.data.errorCode ?? null : null;
  if (!reponse.ok || (enveloppe.success && enveloppe.data.success === false)) {
    throw new ErreurKernel(reponse.status, code, message);
  }
  const donnees = options.schema.safeParse(enveloppe.success ? enveloppe.data.data : brut);
  if (!donnees.success) throw new ErreurKernel(502, "REPONSE_KERNEL_INATTENDUE", "Réponse du Kernel inattendue.");
  return donnees.data;
}
