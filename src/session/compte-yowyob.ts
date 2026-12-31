/**
 * Page « Mon compte » de Yowyob : sessions ouvertes, clés d'accès, appareils, applications
 * connectées, export et fermeture du compte Yowyob. Yowyob demande de ne pas refaire ces écrans :
 * le profil y renvoie.
 *
 * L'adresse vient de YOWAUTH_URL (https://auth-dev.yowyob.com/compte en dev), jamais écrite en
 * dur. N'utilisez pas yowauth.yowyob.com : selon Yowyob, cette adresse ne répond plus.
 */
export function adresseCompteYowyob(env: Record<string, string | undefined> = process.env): string | null {
  const base = env.YOWAUTH_URL?.trim();
  if (!base) return null;
  try {
    const url = new URL(base);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    url.pathname = `${url.pathname.replace(/\/+$/, "")}/compte`;
    url.search = "";
    url.hash = "";
    return url.toString();
  } catch {
    return null;
  }
}
