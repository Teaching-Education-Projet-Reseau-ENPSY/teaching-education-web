/** Langues de l'interface (RNF-09). Le français est la langue de référence. */
export const langues = ["fr", "en"] as const;
export type Langue = (typeof langues)[number];
export const langueParDefaut: Langue = "fr";
/** Cookie qui porte le choix de l'utilisateur ; lu côté serveur pour rendre la bonne langue. */
export const cookieLangue = "te-langue";

export const estLangue = (v: unknown): v is Langue => typeof v === "string" && (langues as readonly string[]).includes(v);
