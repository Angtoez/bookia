// Notificaciones de la persona con sesión (feature 004, contracts/rest-api.md).
import {
  countUnread,
  listNotifications,
  markAllRead,
  markRead,
} from '../services/notificationService.js';

export async function list(req, res) {
  res.json(await listNotifications(req.user._id, req.validated.query));
}

export async function unreadCount(req, res) {
  res.json({ unread_count: await countUnread(req.user._id) });
}

export async function read(req, res) {
  await markRead(req.user._id, req.validated.params.id);
  res.status(204).end();
}

export async function readAll(req, res) {
  await markAllRead(req.user._id);
  res.status(204).end();
}
