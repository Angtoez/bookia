// Auditoría, solo lectura (contracts/rest-api.md § Usuarios y auditoría, FR-028).
import { apiRequest } from './apiClient.js';

/**
 * Página de entradas, de la más reciente a la más antigua. `store` es el id de un
 * establecimiento o `deleted`; `from` y `to` son instantes ISO 8601 ([from, to)).
 */
export const listAuditLogs = ({ entity_type: entityType, store, from, to, page, limit } = {}) =>
  apiRequest('/auditLogs', { query: { entity_type: entityType, store, from, to, page, limit } });
