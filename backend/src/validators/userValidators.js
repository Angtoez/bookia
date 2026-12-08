import { z } from 'zod';
import { AUDIT_ENTITY_TYPES, DELETED_STORES } from '../models/AuditLog.js';
import { USER_ROLES, USER_STATUSES } from '../models/User.js';
import { objectIdSchema, paginationQuerySchema, trimmed } from './common.js';

// Búsqueda opcional por nombre o correo.
export const listUsersQuerySchema = paginationQuerySchema.extend({
  q: trimmed(1, 100).optional(),
});

export const updateUserSchema = z
  .strictObject({
    role: z.enum(USER_ROLES, 'Rol no válido').optional(),
    status: z.enum(USER_STATUSES, 'Estado no válido').optional(),
  })
  .refine((data) => Object.keys(data).length > 0, 'Indica al menos un campo');

// Auditoría: filtros opcionales por tipo de elemento, establecimiento (o los eliminados) y
// fechas. `from` incluye ese instante y `to` lo excluye; el frontend manda el inicio de los días
// en la hora local de quien consulta.
export const listAuditLogsQuerySchema = paginationQuerySchema
  .extend({
    entity_type: z.enum(AUDIT_ENTITY_TYPES, 'Tipo de elemento no válido').optional(),
    store: z.union([objectIdSchema, z.literal(DELETED_STORES)]).optional(),
    from: z.iso.datetime({ offset: true, error: 'Fecha no válida' }).optional(),
    to: z.iso.datetime({ offset: true, error: 'Fecha no válida' }).optional(),
  })
  .refine((q) => !q.from || !q.to || new Date(q.from) < new Date(q.to), {
    message: 'La fecha inicial debe ser anterior a la final',
    path: ['to'],
  });
