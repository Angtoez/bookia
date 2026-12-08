// Consulta de la auditoría: quién hizo qué y cuándo, con el detalle de cada cambio (US7, FR-026 a
// FR-028). Solo lectura. Se filtra por tipo, por establecimiento (o los ya eliminados) y por
// días, con los filtros en la URL.
import { Fragment, useCallback, useEffect, useId, useState } from 'react';
import { useSearchParams } from 'react-router';
import { ErrorMessage } from '../../components/ErrorMessage.jsx';
import { Pagination } from '../../components/Pagination.jsx';
import { Spinner } from '../../components/Spinner.jsx';
import { useApiQuery } from '../../hooks/useApiQuery.js';
import { listAuditLogs } from '../../services/auditLogsService.js';
import { listStores } from '../../services/storesService.js';
import {
  ENTITY_TYPES,
  auditActionLabel,
  auditChanges,
  entityTypeLabel,
  formatAuditValue,
} from '../../utils/auditLabels.js';
import { dayRangeToIso, readDay } from '../../utils/dayRange.js';
import { formatDateTime } from '../../utils/formatDate.js';
import { plural } from '../../utils/plural.js';
import { applyParamChanges, readPage } from '../../utils/searchParams.js';

/** Valor del filtro de establecimiento que reúne los que ya no existen (igual que en la API). */
const DELETED_STORES = 'deleted';
const STORE_PARAM = /^([0-9a-f]{24}|deleted)$/i;

const FIELD =
  'block w-full rounded-md border border-stone-300 bg-surface px-3 py-2 text-base shadow-xs focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent';
const LABEL = 'block text-sm font-medium text-stone-800';

// La API admite hasta 50 por página; basta para el selector de establecimientos.
const fetchStoreOptions = () => listStores({ limit: 50 });

/** Filtros de la URL; los valores no válidos se ignoran. */
function readFilters(searchParams) {
  const raw = searchParams.get('entity_type') ?? '';
  const store = searchParams.get('store') ?? '';
  const from = readDay(searchParams.get('from'));
  let to = readDay(searchParams.get('to'));
  // Un intervalo al revés no tiene entradas: se descarta el final.
  if (from && to && to < from) to = '';
  return {
    entityType: ENTITY_TYPES.includes(raw) ? raw : '',
    store: STORE_PARAM.test(store) ? store : '',
    from,
    to,
  };
}

function ChangeList({ log }) {
  const changes = auditChanges(log.before, log.after);
  if (changes.length === 0) return <p className="text-stone-600">Sin cambios en los campos.</p>;
  return (
    <dl className="grid gap-x-4 gap-y-1 sm:grid-cols-[max-content_1fr]">
      {changes.map(({ field, before, after }) => (
        <Fragment key={field}>
          <dt className="font-mono text-xs text-stone-600">{field}</dt>
          <dd className="break-words text-stone-900">
            {log.before && (
              <span className="text-danger line-through">{formatAuditValue(before)}</span>
            )}
            {log.before && log.after && <span aria-hidden="true"> → </span>}
            {log.before && log.after && <span className="sr-only"> pasa a </span>}
            {log.after && <span className="text-success">{formatAuditValue(after)}</span>}
          </dd>
        </Fragment>
      ))}
    </dl>
  );
}

export function AuditLogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { entityType, store, from, to } = readFilters(searchParams);
  const page = readPage(searchParams.get('page'));
  const filterId = useId();
  const storeId = useId();
  const fromId = useId();
  const toId = useId();
  const [expanded, setExpanded] = useState(() => new Set());
  const hasFilters = Boolean(entityType || store || from || to);

  const fetcher = useCallback(
    () =>
      listAuditLogs({
        entity_type: entityType || undefined,
        store: store || undefined,
        ...dayRangeToIso(from, to),
        page,
      }),
    [entityType, store, from, to, page],
  );
  const { data, error, loading, reload } = useApiQuery(fetcher);
  const { data: stores } = useApiQuery(fetchStoreOptions);
  const setParams = (changes) => setSearchParams((prev) => applyParamChanges(prev, changes));

  useEffect(() => {
    document.title = 'Auditoría · Administración · Bookia';
  }, []);

  const toggle = (id) => {
    const next = new Set(expanded);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setExpanded(next);
  };

  let content;
  if (error) content = <ErrorMessage error={error} onRetry={reload} />;
  else if (!data) content = <Spinner label="Cargando la auditoría…" />;
  else if (data.items.length === 0) {
    content = (
      <p className="rounded-xl border border-dashed border-stone-300 bg-surface px-6 py-10 text-center text-stone-700">
        No hay entradas de auditoría con estos filtros.
      </p>
    );
  } else {
    content = (
      <>
        <div className="relative overflow-x-auto rounded-xl border border-stone-200 bg-surface">
          <table aria-busy={loading} className="w-full min-w-[48rem] text-left text-sm">
            <caption className="sr-only">Entradas de auditoría</caption>
            <thead className="bg-stone-100 text-xs tracking-wide text-stone-600 uppercase">
              <tr>
                <th scope="col" className="px-4 py-3">
                  Fecha y hora
                </th>
                <th scope="col" className="px-4 py-3">
                  Usuario
                </th>
                <th scope="col" className="px-4 py-3">
                  Acción
                </th>
                <th scope="col" className="px-4 py-3">
                  Tipo
                </th>
                <th scope="col" className="px-4 py-3">
                  Elemento
                </th>
                <th scope="col" className="px-4 py-3">
                  <span className="sr-only">Detalle</span>
                </th>
              </tr>
            </thead>
            <tbody className={`divide-y divide-stone-200 ${loading ? 'opacity-60' : ''}`}>
              {data.items.map((log) => {
                const open = expanded.has(log.id);
                const detailId = `audit-${log.id}`;
                return (
                  <Fragment key={log.id}>
                    <tr>
                      <td className="px-4 py-3 whitespace-nowrap text-stone-700">
                        {formatDateTime(log.created_at)}
                      </td>
                      <td className="px-4 py-3 text-stone-900">
                        {log.user ? (
                          log.user.name
                        ) : (
                          <span className="text-stone-500 italic">
                            {log.user_deleted ? 'Cuenta eliminada' : 'Sistema'}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-stone-700">{auditActionLabel(log.action)}</td>
                      <td className="px-4 py-3 text-stone-700">
                        {entityTypeLabel(log.entity_type)}
                      </td>
                      <th scope="row" className="px-4 py-3 font-medium text-stone-900">
                        {log.entity_label || '—'}
                      </th>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => toggle(log.id)}
                          aria-expanded={open}
                          aria-controls={detailId}
                          aria-label={`${open ? 'Ocultar' : 'Ver'} cambios: ${auditActionLabel(log.action)} de «${log.entity_label}»`}
                          className="rounded-md border border-stone-300 px-3 py-1.5 text-sm font-medium whitespace-nowrap text-stone-800 hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                        >
                          {open ? 'Ocultar' : 'Ver cambios'}
                        </button>
                      </td>
                    </tr>
                    {open && (
                      <tr id={detailId} className="bg-stone-50">
                        <td colSpan={6} className="px-4 py-3">
                          <ChangeList log={log} />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="text-sm text-stone-600">{plural(data.total, 'entrada')}</p>
        <Pagination
          page={data.page}
          totalPages={data.total_pages}
          onPageChange={(p) => setParams({ page: p })}
        />
      </>
    );
  }

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">Auditoría</h1>
        <p className="text-sm text-stone-600">Las entradas no se pueden modificar ni borrar.</p>
      </div>
      <div className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1.5fr_1fr_1fr_auto]">
        <div className="space-y-1">
          <label htmlFor={filterId} className={LABEL}>
            Tipo
          </label>
          <select
            id={filterId}
            value={entityType}
            onChange={(event) => setParams({ entity_type: event.target.value })}
            className={FIELD}
          >
            <option value="">Todos</option>
            {ENTITY_TYPES.map((type) => (
              <option key={type} value={type}>
                {entityTypeLabel(type)}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <label htmlFor={storeId} className={LABEL}>
            Establecimiento
          </label>
          <select
            id={storeId}
            value={store}
            onChange={(event) => setParams({ store: event.target.value })}
            className={FIELD}
          >
            <option value="">Todos</option>
            {(stores?.items ?? []).map((option) => (
              <option key={option.id} value={option.id}>
                {option.name}
              </option>
            ))}
            <option value={DELETED_STORES}>Establecimientos eliminados</option>
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:col-span-2 lg:col-span-2">
          <div className="space-y-1">
            <label htmlFor={fromId} className={LABEL}>
              Desde
            </label>
            <input
              id={fromId}
              type="date"
              value={from}
              max={to || undefined}
              onChange={(event) => setParams({ from: event.target.value })}
              className={FIELD}
            />
          </div>
          <div className="space-y-1">
            <label htmlFor={toId} className={LABEL}>
              Hasta
            </label>
            <input
              id={toId}
              type="date"
              value={to}
              min={from || undefined}
              onChange={(event) => setParams({ to: event.target.value })}
              className={FIELD}
            />
          </div>
        </div>
        {hasFilters && (
          <button
            type="button"
            onClick={() => setParams({ entity_type: '', store: '', from: '', to: '' })}
            className="justify-self-start rounded-md px-2 py-2 text-sm font-medium text-accent underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            Quitar filtros
          </button>
        )}
      </div>
      {content}
    </section>
  );
}
