/** Jeton non signé, pour les tests : seul son contenu est lu par le frontend. */
export function jeton(contenu: Record<string, unknown>): string {
  const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString("base64url");
  return `${b64({ alg: "none" })}.${b64(contenu)}.signature`;
}
export const dansSecondes = (s: number) => Math.floor(Date.now() / 1000) + s;
