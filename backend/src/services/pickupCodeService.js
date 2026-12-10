// Códigos de recogida de las reservas (feature 003, research R2 y R3).
import mongoose from 'mongoose';
import { Reservation } from '../models/Reservation.js';
import { generatePickupCode } from '../utils/pickupCode.js';

const MAX_ATTEMPTS = 3;
// sanitizeFilter está activo: los operadores propios se marcan como de confianza.
const withoutCode = () => ({ pickup_code: mongoose.trusted({ $exists: false }) });

/** true si el error es un choque del índice único de pickup_code. */
export function isPickupCodeConflict(err) {
  return err?.code === 11000 && Boolean(err.keyPattern?.pickup_code ?? err.keyValue?.pickup_code);
}

/**
 * Repite `fn` con otro código si choca con uno existente. Un choque es casi imposible (31⁸
 * combinaciones), pero el índice único lo convierte en error y aquí se resuelve.
 */
export async function withPickupCodeRetry(fn) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await fn();
    } catch (err) {
      if (!isPickupCodeConflict(err) || attempt >= MAX_ATTEMPTS) throw err;
    }
  }
}

/**
 * Da código a las reservas creadas antes de la feature 003. Se llama al arrancar; es idempotente
 * y no pisa un código que otra instancia haya puesto a la vez. Devuelve cuántas ha actualizado.
 */
export async function ensurePickupCodes() {
  const missing = await Reservation.find(withoutCode()).select('_id').lean();
  let assigned = 0;
  for (const { _id: id } of missing) {
    const result = await withPickupCodeRetry(() =>
      Reservation.updateOne(
        { _id: id, ...withoutCode() },
        { $set: { pickup_code: generatePickupCode() } },
      ),
    );
    assigned += result.modifiedCount;
  }
  return assigned;
}
