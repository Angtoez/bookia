// Notificaciones de la persona con sesión (feature 004, contracts/rest-api.md).
import { apiRequest } from './apiClient.js';

/** Las más recientes primero, con `unread_count`. */
export const listNotifications = ({ page, limit = 10 } = {}) =>
  apiRequest('/notifications', { query: { page, limit } });

/** Solo el número de no leídas: es lo que se consulta cada 60 s. */
export const getUnreadCount = () => apiRequest('/notifications/unreadCount');

export const markNotificationRead = (id) =>
  apiRequest(`/notifications/${encodeURIComponent(id)}/read`, { method: 'POST' });

export const markAllNotificationsRead = () =>
  apiRequest('/notifications/readAll', { method: 'POST' });
