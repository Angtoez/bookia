// Notificaciones (feature 004). Solo usuarios: el administrador no reserva y no tiene campana.
// Toda consulta filtra por la cuenta de la sesión.
import { Router } from 'express';
import { list, read, readAll, unreadCount } from '../controllers/notificationsController.js';
import { authenticate } from '../middlewares/authenticate.js';
import { requireRole } from '../middlewares/requireRole.js';
import { validate } from '../middlewares/validate.js';
import { idParamSchema, paginationQuerySchema } from '../validators/common.js';

export function createNotificationsRouter() {
  const router = Router();
  router.use(authenticate, requireRole('user'));

  router.get('/', validate({ query: paginationQuerySchema }), list);
  router.get('/unreadCount', unreadCount);
  router.post('/readAll', readAll);
  router.post('/:id/read', validate({ params: idParamSchema }), read);
  return router;
}
