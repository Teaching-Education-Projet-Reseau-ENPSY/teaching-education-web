/** Adresse de notre API vue par le serveur Next (jamais par le navigateur). */
export const urlApi = () => (process.env.TE_API_URL ?? "http://localhost:8080").replace(/\/$/, "");
