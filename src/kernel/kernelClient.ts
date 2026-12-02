export type KernelClientOptions = {
  baseUrl?: string;
  tenantId?: string;
  clientId?: string;
  organizationId?: string;
  accessToken?: string;
  /** Délai maximal de l'appel, en millisecondes. */
  timeoutMs?: number;
};


/** Délai au-delà duquel un appel Kernel est abandonné : sans cela un fetch peut pendre indéfiniment. */
const DEFAULT_TIMEOUT_MS = 10_000;

export class KernelApiError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
  }
}

export async function kernelFetch<T>(path: string, options: KernelClientOptions & RequestInit = {}): Promise<T> {
  const baseUrl = options.baseUrl ?? process.env.NEXT_PUBLIC_API_URL ?? "/api/kernel";
  const headers = new Headers(options.headers);
  if (options.tenantId || process.env.NEXT_PUBLIC_KERNEL_TENANT_ID) {
    headers.set("X-Tenant-Id", options.tenantId ?? process.env.NEXT_PUBLIC_KERNEL_TENANT_ID ?? "");
  }
  if (options.clientId || process.env.NEXT_PUBLIC_KERNEL_CLIENT_ID) {
    headers.set("X-Client-Id", options.clientId ?? process.env.NEXT_PUBLIC_KERNEL_CLIENT_ID ?? "");
  }
  if (options.organizationId) headers.set("X-Organization-Id", options.organizationId);
  if (options.accessToken) headers.set("Authorization", `Bearer ${options.accessToken}`);
  if (options.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`${baseUrl}${path}`, { ...options, headers, signal: options.signal ?? controller.signal });
    if (!response.ok) throw new KernelApiError(response.status, await response.text());
    return (await response.json()) as T;
  } catch (error) {
    // Un abandon est traduit comme les autres échecs : l'appelant n'a qu'un type d'erreur à gérer.
    if (error instanceof Error && error.name === "AbortError") {
      throw new KernelApiError(504, `Le Kernel n'a pas répondu en ${timeoutMs} ms (${path}).`);
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}
