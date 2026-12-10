// Monta todos los routers de la API bajo /api.
import { Router } from 'express';
import { createAccountRouter } from './accountRoutes.js';
import { createAuditLogsRouter } from './auditLogsRoutes.js';
import { createAuthRouter } from './authRoutes.js';
import { createBooksRouter } from './booksRoutes.js';
import { createConfigRouter } from './configRoutes.js';
import { createFavoritesRouter } from './favoritesRoutes.js';
import { createNotificationsRouter } from './notificationsRoutes.js';
import { createReservationsRouter } from './reservationsRoutes.js';
import { createStoresRouter } from './storesRoutes.js';
import { createUsersRouter } from './usersRoutes.js';

export function createApiRouter() {
  const router = Router();
  router.use('/auth', createAuthRouter());
  router.use('/account', createAccountRouter());
  router.use('/', createConfigRouter());
  router.use('/books', createBooksRouter());
  router.use('/stores', createStoresRouter());
  router.use('/reservations', createReservationsRouter());
  router.use('/favorites', createFavoritesRouter());
  router.use('/notifications', createNotificationsRouter());
  router.use('/users', createUsersRouter());
  router.use('/auditLogs', createAuditLogsRouter());
  return router;
}
