// Affiché par <Suspense> pendant le chargement des produits.

export function SqueletteCatalogue() {
  return (
    <div role="status" aria-label="Chargement des produits">
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <li key={i} className="h-64 animate-pulse rounded-lg border border-zinc-200 bg-white p-4">
            <div className="mb-4 h-32 rounded-md bg-zinc-100" />
            <div className="mb-2 h-4 w-2/3 rounded bg-zinc-100" />
            <div className="h-4 w-1/3 rounded bg-zinc-100" />
          </li>
        ))}
      </ul>
    </div>
  );
}
