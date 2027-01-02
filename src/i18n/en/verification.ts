import type { Dictionnaire } from "../fr";

export const verification: Dictionnaire["verification"] = {
  titre: "Verify an attestation or a certificate",
  description: "Enter the code printed at the bottom of the document, or open the verification address that comes with it. No account needed.",
  champCode: "Verification code",
  aideCode: "20 letters and digits printed at the bottom of the document. Dashes and spaces are ignored.",
  formatInvalide: "This code is not complete: it has 20 characters, letters A to Z and digits 2 to 7.",
  verifier: "Verify",
  verificationEnCours: "Checking…",
  inconnu: "No document has this code",
  inconnuDetail: "Check what you typed. If the code matches the document, it was not issued on the platform.",
  indisponible: "Verification is temporarily unavailable",
  indisponibleDetail: "This says nothing about the document. Try again in a moment.",
  resultat: "Verification result",
  types: { ATTESTATION_SUIVI: "Attestation of attendance", CERTIFICAT_REUSSITE: "Certificate of achievement" },
  verdicts: {
    valide: { titre: "Authentic and valid document", detail: "It was issued on the platform and has been neither modified nor revoked." },
    altere: { titre: "Altered content", detail: "What is stored no longer matches the issued document. Do not rely on it and contact the institution." },
    emetteurSuspendu: { titre: "Valid, issuer suspended since", detail: "The document is authentic. The institution that issued it is currently suspended." },
    emetteurRevoque: { titre: "Valid, issuer revoked since", detail: "The document is authentic. The institution that issued it may no longer issue documents." },
    revoque: { titre: "Revoked document", detail: "The institution cancelled this document: it no longer has any value." }
  },
  document: "Document",
  statut: "Document status",
  etats: { VALIDE: "Valid", REVOQUE: "Revoked" },
  titulaire: "Holder",
  nomDeclare: "Name declared by the issuing institution.",
  formation: "Course",
  formationVersion: (titre: string, version: number) => `${titre} (version ${version})`,
  moyenne: "Average",
  moyenneEtSeuil: (moyenne: string, seuil: string) => `${moyenne} / 20 (pass mark: ${seuil} / 20)`,
  delivreLe: "Issued on",
  revoqueLe: "Revoked on",
  emetteur: "Issuing institution",
  etatEmetteur: "Issuer status",
  etatsEmetteur: { VERIFIEE: "Verified institution", SUSPENDUE: "Suspended institution", REVOQUEE: "Revoked institution", INCONNUE: "Unknown status" },
  etatALEmission: (etat: string) => `When the document was issued: ${etat}.`,
  integrite: "Integrity check",
  integrites: { INTACTE: "Document intact: the content has not been altered.", ALTEREE: "Document altered: the fingerprint no longer matches." },
  apercu: {
    titre: "Preview of the issued document",
    aide: "Simplified view: only the original PDF is authoritative.",
    qrCode: "QR code that opens the verification page of this document",
    delivreA: "issued to",
    pourLaFormation: "for the course"
  },
  telecharger: "Download the original (PDF)",
  comparer: "Compare with the file you received",
  champFichier: "PDF file received",
  aideFichier: "The file stays on your device: only its fingerprint is compared.",
  comparaisonEnCours: "Comparing…",
  comparaison: {
    concorde: "Your file is identical to the issued document.",
    differente: "Your file differs from the issued document: it was modified or saved again.",
    indisponible: "The comparison did not go through. Try again in a moment."
  },
  autre: "Verify another document"
};
