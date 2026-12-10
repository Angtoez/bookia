// Notificaciones de las reservas (feature 004, research R1, R2 y R4).
import mongoose from 'mongoose';
import { Notification } from '../models/Notification.js';
import { Reservation } from '../models/Reservation.js';
import { notFound } from '../utils/httpError.js';
import { paginate } from '../utils/pagination.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const NOTIFICATIONS_PAGE = 10;
// Cancelaciones que no se avisan: las hace la propia persona.
const SILENT_CANCEL_REASONS = ['user', 'account_deleted'];

/** Tipo de aviso que provoca una transición, o null si no se avisa (FR-001, FR-002, FR-004). */
export function notificationTypeFor(to, reason) {
  if (to === 'ready') return 'reservation_ready';
  if (to === 'expired') return 'reservation_expired';
  if (to === 'cancelled' && !SILENT_CANCEL_REASONS.includes(reason)) {
    return 'reservation_cancelled';
  }
  return null;
}

const fromReservation = (reservation, type) => ({
  user_id: reservation.user_id,
  type,
  reservation_id: reservation._id,
  book_title: reservation.book_title,
  store_name: reservation.store_name,
  expires_at: reservation.expires_at ?? null,
  cancel_reason: reservation.cancel_reason ?? null,
});

/**
 * Crea el aviso de una transición dentro de su misma transacción (FR-005). `updated` es la
 * reserva ya cambiada: tiene el nuevo plazo y el motivo de cancelación.
 */
export async function notifyTransition(updated, to, session) {
  const type = notificationTypeFor(to, updated.cancel_reason);
  if (!type) return null;
  const [created] = await Notification.create([fromReservation(updated, type)], { session });
  return created;
}

const isDuplicateKey = (err) =>
  err?.code === 11000 || err?.writeErrors?.every((e) => e.code === 11000);

/**
 * Avisa una vez de las reservas listas cuyo plazo vence en menos de 24 h (FR-003, R2).
 * Devuelve cuántos avisos ha creado.
 */
export async function notifyExpiringSoon(now = new Date()) {
  const candidates = await Reservation.find({
    is_active: true,
    status: 'ready',
    expires_at: mongoose.trusted({ $gt: now, $lte: new Date(now.getTime() + DAY_MS) }),
  }).lean();
  if (candidates.length === 0) return 0;
  const notified = await Notification.distinct('reservation_id', {
    type: 'reservation_expiring',
    reservation_id: mongoose.trusted({ $in: candidates.map((r) => r._id) }),
  });
  const already = new Set(notified.map(String));
  const missing = candidates.filter((r) => !already.has(String(r._id)));
  if (missing.length === 0) return 0;
  try {
    const created = await Notification.insertMany(
      missing.map((r) => fromReservation(r, 'reservation_expiring')),
      { ordered: false },
    );
    return created.length;
  } catch (err) {
    // Otra instancia ya creó alguno: el índice único lo impide y no es un error.
    if (!isDuplicateKey(err)) throw err;
    return err.insertedDocs?.length ?? 0;
  }
}

/** Notification según contracts/rest-api.md. */
export function toPublicNotification(notification) {
  return {
    id: String(notification._id),
    type: notification.type,
    reservation_id: String(notification.reservation_id),
    book_title: notification.book_title,
    store_name: notification.store_name,
    expires_at: notification.expires_at ?? null,
    cancel_reason: notification.cancel_reason ?? null,
    read: notification.read_at != null,
    created_at: notification.created_at,
  };
}

export const countUnread = (userId) =>
  Notification.countDocuments({ user_id: userId, read_at: null });

export async function listNotifications(userId, { page, limit } = {}) {
  const [result, unread] = await Promise.all([
    paginate(
      Notification,
      { user_id: userId },
      { sort: { created_at: -1, _id: -1 }, page, limit: limit ?? NOTIFICATIONS_PAGE },
    ),
    countUnread(userId),
  ]);
  return { ...result, items: result.items.map(toPublicNotification), unread_count: unread };
}

/** Marca como leída una notificación propia; la de otra persona no se encuentra (SC-004). */
export async function markRead(userId, notificationId) {
  const found = await Notification.findOne({ _id: notificationId, user_id: userId });
  if (!found) throw notFound('Notificación no encontrada');
  if (!found.read_at) {
    found.read_at = new Date();
    await found.save();
  }
}

export async function markAllRead(userId) {
  await Notification.updateMany(
    { user_id: userId, read_at: null },
    { $set: { read_at: new Date() } },
  );
}
