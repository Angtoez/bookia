// Mensaje de error de la API (error.message) con reintento opcional.
export function ErrorMessage({ error, onRetry }) {
  if (!error) return null;
  const message = typeof error === 'string' ? error : error.message;
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-danger-line bg-danger-soft px-4 py-3 text-sm text-danger"
    >
      <p>{message || 'Ha ocurrido un error inesperado'}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-md border border-danger-line bg-surface px-3 py-1 font-medium hover:bg-danger-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger"
        >
          Reintentar
        </button>
      )}
    </div>
  );
}
