import { redirect } from "next/navigation";
import { urlApi } from "@/api/config";
import { cheminCertificat } from "@/features/certification/api-verification";
import { codeLisible, normaliserCode } from "@/features/certification/regles";

/**
 * PDF d'un document valide (certification.yaml), relayé sans jeton : la route de l'API est publique
 * et l'adresse de l'API n'a pas à être joignable depuis le navigateur. Document révoqué, inconnu ou
 * API injoignable : retour à la page de vérification, qui dit ce qu'il en est.
 */
export async function GET(_requete: Request, { params }: { params: Promise<{ code: string }> }) {
  const code = normaliserCode((await params).code);
  if (!code) redirect("/verifier");
  let pdf: Response | null = null;
  try {
    pdf = await fetch(`${urlApi()}${cheminCertificat(code)}/pdf`, { cache: "no-store", redirect: "error", signal: AbortSignal.timeout(15_000) });
  } catch { /* API injoignable */ }
  if (!pdf?.ok || !pdf.body) redirect(`/verifier/${codeLisible(code)}`);
  return new Response(pdf.body, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="document-${codeLisible(code)}.pdf"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex"
    }
  });
}
