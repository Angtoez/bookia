import { z } from 'zod';
import { RESERVATION_STATUSES } from '../models/Reservation.js';
import { normalizePickupCode } from '../utils/pickupCode.js';
import { objectIdSchema, paginationQuerySchema } from './common.js';

export const createReservationSchema = z.object({
  book_id: objectIdSchema,
  store_id: objectIdSchema,
});

const statusSchema = z.enum(RESERVATION_STATUSES, 'Estado de reserva no válido');

// "Mis reservas": filtro opcional por estado.
export const listMyReservationsQuerySchema = paginationQuerySchema.extend({
  status: statusSchema.optional(),
});

// Listado de administración: estado y tienda opcionales.
export const listReservationsQuerySchema = listMyReservationsQuerySchema.extend({
  store_id: objectIdSchema.optional(),
});

// Búsqueda por código de recogida (feature 003): se normaliza a BK-XXXX-XXXX antes de consultar.
export const pickupCodeParamSchema = z.object({
  code: z
    .string()
    .max(40)
    .transform((value, ctx) => {
      const code = normalizePickupCode(value);
      if (!code) {
        ctx.addIssue({ code: 'custom', message: 'El código de recogida no es válido' });
        return z.NEVER;
      }
      return code;
    }),
});
