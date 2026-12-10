// Aviso para una persona sobre una de sus reservas (feature 004, data-model § Notification).
import mongoose from 'mongoose';
import { CANCEL_REASONS } from './Reservation.js';
import { toJSONOptions } from '../utils/toJSON.js';

export const NOTIFICATION_TYPES = [
  'reservation_ready',
  'reservation_cancelled',
  'reservation_expiring',
  'reservation_expired',
];

// Las notificaciones se borran solas a los 90 días (FR-009).
export const NOTIFICATION_TTL_SECONDS = 90 * 24 * 60 * 60;

const { ObjectId } = mongoose.Schema.Types;

const notificationSchema = new mongoose.Schema(
  {
    user_id: { type: ObjectId, ref: 'User', required: true },
    type: { type: String, enum: NOTIFICATION_TYPES, required: true },
    reservation_id: { type: ObjectId, ref: 'Reservation', required: true },
    // Copias de la reserva, como en Reservation: el libro o la tienda pueden borrarse.
    book_title: { type: String, required: true },
    store_name: { type: String, required: true },
    expires_at: { type: Date, default: null },
    cancel_reason: { type: String, enum: [...CANCEL_REASONS, null], default: null },
    read_at: { type: Date, default: null },
  },
  {
    collection: 'notifications',
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
    toJSON: toJSONOptions(),
  },
);

notificationSchema.index({ user_id: 1, created_at: -1 });
notificationSchema.index({ user_id: 1, read_at: 1 });
// Un aviso de cada tipo por reserva (FR-006), aunque el job corra en dos instancias.
notificationSchema.index({ reservation_id: 1, type: 1 }, { unique: true });
notificationSchema.index({ created_at: 1 }, { expireAfterSeconds: NOTIFICATION_TTL_SECONDS });

export const Notification = mongoose.model('Notification', notificationSchema);
