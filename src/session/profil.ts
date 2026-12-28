import { cookies } from "next/headers";
import { z } from "zod";
import { appelKernelServeur } from "@/kernel/server/kernelServeur";
import { COOKIE_ACCES, COOKIE_TENANT } from "./cookies";

/** Profil de l'utilisateur connecté (GET /api/users/me du Kernel, schéma UserAccountResponse). */
export const Profil = z.object({
  id: z.string(),
  username: z.string().nullable().optional(),
  firstName: z.string().nullable().optional(),
  lastName: z.string().nullable().optional(),
  email: z.string().nullable().optional(),
  emailVerified: z.boolean().nullable().optional()
});
export type Profil = z.infer<typeof Profil>;

/** Lu côté serveur avec le jeton du cookie : le navigateur n'appelle jamais le Kernel pour cela. */
export async function profilCourant(): Promise<Profil | null> {
  const magasin = await cookies();
  const jeton = magasin.get(COOKIE_ACCES)?.value;
  if (!jeton) return null;
  return appelKernelServeur("/api/users/me", { methode: "GET", jeton, tenant: magasin.get(COOKIE_TENANT)?.value, schema: Profil });
}
