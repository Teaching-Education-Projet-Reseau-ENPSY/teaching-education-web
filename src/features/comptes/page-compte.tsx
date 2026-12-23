/** Gabarit des pages de compte : titre, phrase utile, contenu. */
export function PageCompte({ titre, description, children }: { titre: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <h1 className="text-3xl font-semibold">{titre}</h1>
      {description && <p className="mt-2 text-ink-2">{description}</p>}
      {children}
    </div>
  );
}
