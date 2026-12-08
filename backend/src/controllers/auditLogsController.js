// Consulta de la auditoría, solo lectura (US7, FR-028). Los autores se buscan aparte, sin
// populate, para distinguir una acción del sistema (sin user_id) de una cuenta borrada (con
// user_id pero sin documento; feature 002, research R5).
import mongoose from 'mongoose';
import { AuditLog, DELETED_STORES } from '../models/AuditLog.js';
import { Store } from '../models/Store.js';
import { User } from '../models/User.js';
import { paginate } from '../utils/pagination.js';
import { toAuditLog } from '../utils/presenters.js';

// Los snapshots guardan store_id como ObjectId; se acepta también la cadena por si alguna
// entrada se escribió a mano.
const idVariants = (ids) =>
  ids.flatMap((id) => [new mongoose.Types.ObjectId(String(id)), String(id)]);

/**
 * Condición de un establecimiento: su propia entrada (alta, cambios, baja) y las de su
 * inventario, que lo identifican por before.store_id o after.store_id. Con `deleted`, las de
 * los establecimientos que ya no existen.
 */
async function storeCondition(store) {
  if (store === DELETED_STORES) {
    const current = idVariants((await Store.find({}, '_id').lean()).map((s) => s._id));
    const notCurrent = mongoose.trusted({ $nin: current });
    return [
      { entity_type: 'store', entity_id: notCurrent },
      {
        entity_type: 'store_book',
        $and: [{ 'before.store_id': notCurrent }, { 'after.store_id': notCurrent }],
      },
    ];
  }
  const ids = mongoose.trusted({ $in: idVariants([store]) });
  return [
    { entity_type: 'store', entity_id: ids },
    { entity_type: 'store_book', 'before.store_id': ids },
    { entity_type: 'store_book', 'after.store_id': ids },
  ];
}

/** Filtro de MongoDB a partir de la query validada. */
export async function buildAuditFilter({ entity_type: entityType, store, from, to }) {
  const filter = {};
  if (entityType) filter.entity_type = entityType;
  if (from || to) {
    filter.created_at = mongoose.trusted({
      ...(from && { $gte: new Date(from) }),
      ...(to && { $lt: new Date(to) }),
    });
  }
  if (store) filter.$or = await storeCondition(store);
  return filter;
}

export async function listAuditLogs(req, res) {
  const { page, limit, ...filters } = req.validated.query;
  const result = await paginate(AuditLog, await buildAuditFilter(filters), {
    sort: { created_at: -1, _id: -1 },
    page,
    limit,
  });
  const ids = [
    ...new Set(
      result.items
        .map((log) => log.user_id)
        .filter(Boolean)
        .map(String),
    ),
  ];
  const authors = ids.length
    ? await User.find({ _id: mongoose.trusted({ $in: ids }) }, 'name')
    : [];
  const usersById = new Map(authors.map((user) => [String(user._id), user]));
  res.json({ ...result, items: result.items.map((log) => toAuditLog(log, usersById)) });
}
