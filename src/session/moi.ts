import { z } from "zod";

/**
 * Utilisateur connecté, tel que le renvoie GET /api/moi (contrat docs/contrats/socle.yaml de
 * l'API, M1). Le frontend s'en sert pour choisir les espaces et la navigation à afficher ; les
 * droits réels restent vérifiés par l'API à chaque requête.
 */
export const RoleCampus = z.enum(["ADMINISTRATEUR", "FORMATEUR", "ETUDIANT"]);
export type RoleCampus = z.infer<typeof RoleCampus>;

export const RolePlateforme = z.enum(["ADMINISTRATEUR"]);
export type RolePlateforme = z.infer<typeof RolePlateforme>;

export const Moi = z.object({
  id: z.string(),
  email: z.string().nullable().optional(),
  nomUtilisateur: z.string().nullable().optional(),
  institutions: z.array(z.object({ institutionId: z.string(), roles: z.array(RoleCampus) })),
  rolesPlateforme: z.array(RolePlateforme)
});
export type Moi = z.infer<typeof Moi>;
