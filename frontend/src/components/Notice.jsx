// Aviso de éxito que los lectores de pantalla anuncian sin interrumpir.
export function Notice({ message, onDismiss }) {
  return (
    <div role="status" aria-live="polite">
      {message && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-success-line bg-success-soft px-4 py-3 text-sm text-success">
          <p>{message}</p>
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Cerrar aviso"
              className="rounded-md px-2 font-medium hover:bg-success-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-success"
            >
              ×
            </button>
          )}
        </div>
      )}
    </div>
  );
}
