/** Adresse de notre API vue par le serveur Next (jamais par le navigateur). */
export const urlApi = () => (process.env.TE_API_URL ?? "http://localhost:8080").replace(/\/$/, "");

/** Le relais /api/te n'atteint que les routes /api/... de notre API, sans remontée de chemin. */
export const cheminApiAutorise = (chemin: string) => !chemin.includes("..") && chemin.startsWith("api/");
