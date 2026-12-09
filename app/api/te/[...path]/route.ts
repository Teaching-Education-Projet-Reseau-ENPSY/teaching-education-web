import { NextRequest, NextResponse } from "next/server";
import { urlApi } from "@/api/config";
import { COOKIE_ACCES, COOKIE_INSTITUTION } from "@/session/cookies";

/**
 * Relais navigateur → notre API (teaching-education-api). Le navigateur ne détient pas le jeton
 * (cookie httpOnly) : ce relais l'ajoute, avec l'institution choisie (X-Institution-Id).
 * Seules les routes /api/... de notre API sont atteignables.
 */
type Contexte = { params: Promise<{ path: string[] }> };

const ENTETES_RELAYES = ["accept", "accept-language", "content-type", "x-correlation-id"];
const ENTETES_RETIRES = ["content-encoding", "content-length", "transfer-encoding", "connection", "set-cookie"];

async function relayer(requete: NextRequest, { params }: Contexte) {
  const chemin = (await params).path.join("/");
  if (chemin.includes("..") || !chemin.startsWith("api/")) {
    return NextResponse.json({ status: 403, code: "CHEMIN_NON_AUTORISE", message: "Chemin non autorisé." }, { status: 403 });
  }
  const entetes = new Headers();
  for (const nom of ENTETES_RELAYES) {
    const v = requete.headers.get(nom);
    if (v) entetes.set(nom, v);
  }
  const jeton = requete.cookies.get(COOKIE_ACCES)?.value;
  if (jeton) entetes.set("Authorization", `Bearer ${jeton}`);
  const institution = requete.cookies.get(COOKIE_INSTITUTION)?.value;
  if (institution) entetes.set("X-Institution-Id", institution);

  let reponse: Response;
  try {
    reponse = await fetch(`${urlApi()}/${chemin}${requete.nextUrl.search}`, {
      method: requete.method,
      headers: entetes,
      body: ["GET", "HEAD"].includes(requete.method) ? undefined : await requete.arrayBuffer(),
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(30_000)
    });
  } catch {
    return NextResponse.json({ status: 503, code: "API_INJOIGNABLE", message: "Le service ne répond pas." }, { status: 503 });
  }
  const sortie = new Headers(reponse.headers);
  for (const nom of ENTETES_RETIRES) sortie.delete(nom);
  return new NextResponse(reponse.body, { status: reponse.status, headers: sortie });
}

export { relayer as GET, relayer as POST, relayer as PUT, relayer as PATCH, relayer as DELETE };
