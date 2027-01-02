import { z } from "zod";
import { ErreurKernel } from "./kernelServeur";

/** Réponse de POST /api/files (core FILE) : { success, data: { id, … }, errorCode }. */
const Reponse = z.object({
  success: z.boolean().optional(),
  data: z.object({ id: z.union([z.string().min(1), z.number()]) }).nullable().optional(),
  message: z.string().nullable().optional(),
  errorCode: z.string().nullable().optional()
});

/**
 * Relaie un formulaire multipart (champ `file`) vers le core FILE, sans le garder en mémoire : le
 * corps est transmis au fil de l'eau. Renvoie l'identifiant Kernel du fichier, à rattacher ensuite
 * par notre API (façade de M9), qui contrôle propriétaire, type et taille réels.
 */
export async function televerserAuKernel(corps: ReadableStream<Uint8Array>, options: {
  typeContenu: string; jeton: string; tenant?: string; signal?: AbortSignal;
}): Promise<string> {
  const base = (process.env.KERNEL_BASE_URL ?? "https://kernel-core-dev.yowyob.com").replace(/\/$/, "");
  const entetes = new Headers({ Accept: "application/json", "Content-Type": options.typeContenu, Authorization: `Bearer ${options.jeton}` });
  if (process.env.KERNEL_CLIENT_ID) entetes.set("X-Client-Id", process.env.KERNEL_CLIENT_ID);
  if (process.env.KERNEL_API_KEY) entetes.set("X-Api-Key", process.env.KERNEL_API_KEY);
  const tenant = options.tenant || process.env.KERNEL_TENANT_ID;
  if (tenant) entetes.set("X-Tenant-Id", tenant);

  let reponse: Response;
  try {
    // duplex : exigé par fetch pour un corps envoyé au fil de l'eau (absent des types du DOM).
    const requete: RequestInit & { duplex: "half" } = { method: "POST", headers: entetes, body: corps, duplex: "half", cache: "no-store", redirect: "error", signal: options.signal };
    reponse = await fetch(`${base}/api/files`, requete);
  } catch {
    throw new ErreurKernel(503, "KERNEL_INJOIGNABLE", "Le service de fichiers ne répond pas.");
  }
  const lu = Reponse.safeParse(await reponse.json().catch(() => null));
  if (!reponse.ok || (lu.success && lu.data.success === false)) {
    throw new ErreurKernel(reponse.ok ? 502 : reponse.status, lu.success ? lu.data.errorCode ?? null : null, lu.success ? lu.data.message ?? "" : "");
  }
  if (!lu.success || !lu.data.data) throw new ErreurKernel(502, "REPONSE_KERNEL_INATTENDUE", "Réponse du Kernel inattendue.");
  return String(lu.data.data.id);
}
