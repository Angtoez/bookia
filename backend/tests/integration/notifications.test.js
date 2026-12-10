// Notificaciones de las reservas (feature 004).
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { runExpiration } from '../../src/jobs/expireReservations.js';
import { Notification } from '../../src/models/Notification.js';
import { Reservation } from '../../src/models/Reservation.js';
import { notifyExpiringSoon } from '../../src/services/notificationService.js';
import { clearDb, startDb, stopDb } from '../helpers/db.js';
import {
  DEFAULT_PASSWORD,
  createAdmin,
  createBook,
  createStore,
  createStoreBook,
  createUser,
  sessionCookieFor,
} from '../helpers/factories.js';

const app = createApp();
const HOUR_MS = 60 * 60 * 1000;
let user;
let cookie;
let adminCookie;

async function reserve(as = cookie) {
  const book = await createBook();
  const store = await createStore();
  await createStoreBook({ book_id: book._id, store_id: store._id, stock: 2 });
  const res = await request(app)
    .post('/api/reservations')
    .set('Cookie', as)
    .send({ book_id: String(book._id), store_id: String(store._id) });
  return { ...res.body, book, store };
}

const post = (path, as = adminCookie) => request(app).post(`/api/${path}`).set('Cookie', as);
const list = (as = cookie, query = '') =>
  request(app).get(`/api/notifications${query}`).set('Cookie', as);

beforeAll(startDb);
afterAll(stopDb);
beforeEach(async () => {
  await clearDb();
  user = await createUser();
  cookie = sessionCookieFor(user);
  adminCookie = sessionCookieFor(await createAdmin());
});

describe('creación', () => {
  it('avisa al titular cuando la reserva está lista', async () => {
    const r = await reserve();
    const ready = await post(`reservations/${r.id}/ready`);
    expect(ready.status).toBe(200);

    const res = await list();
    expect(res.status).toBe(200);
    expect(res.body.unread_count).toBe(1);
    expect(res.body.items).toHaveLength(1);
    expect(res.body.items[0]).toMatchObject({
      type: 'reservation_ready',
      reservation_id: r.id,
      book_title: r.book.title,
      store_name: r.store.name,
      expires_at: ready.body.expires_at,
      cancel_reason: null,
      read: false,
    });
  });

  it('avisa de las cancelaciones de la tienda y de las cascadas, no de las propias', async () => {
    const byAdmin = await reserve();
    const byUser = await reserve();
    const byCascade = await reserve();
    await post(`reservations/${byAdmin.id}/cancel`);
    await post(`reservations/${byUser.id}/cancel`, cookie);
    const deleted = await request(app)
      .delete(`/api/books/${byCascade.book_id}`)
      .set('Cookie', adminCookie);
    expect(deleted.status).toBe(204);

    const { body } = await list();
    const reasons = body.items.map((n) => [n.type, n.reservation_id, n.cancel_reason]);
    expect(reasons).toHaveLength(2);
    expect(reasons).toContainEqual(['reservation_cancelled', byAdmin.id, 'admin']);
    expect(reasons).toContainEqual(['reservation_cancelled', byCascade.id, 'book_deleted']);
  });

  it('avisa cuando la reserva caduca', async () => {
    const r = await reserve();
    await Reservation.updateOne({ _id: r.id }, { $set: { expires_at: new Date(Date.now() - 1) } });
    expect(await runExpiration()).toBe(1);
    const { body } = await list();
    expect(body.items.map((n) => n.type)).toEqual(['reservation_expired']);
  });

  it('una transición rechazada no crea notificación', async () => {
    const r = await reserve();
    expect((await post(`reservations/${r.id}/pickup`)).status).toBe(409);
    expect(await Notification.countDocuments()).toBe(0);
  });
});

describe('caduca pronto', () => {
  async function readyExpiringIn(hours) {
    const r = await reserve();
    await post(`reservations/${r.id}/ready`);
    await Reservation.updateOne(
      { _id: r.id },
      { $set: { expires_at: new Date(Date.now() + hours * HOUR_MS) } },
    );
    return r;
  }

  it('avisa una sola vez de las reservas listas que vencen en menos de 24 h', async () => {
    const soon = await readyExpiringIn(12);
    await readyExpiringIn(48);
    await reserve(); // pendiente: no se avisa

    expect(await notifyExpiringSoon()).toBe(1);
    expect(await notifyExpiringSoon()).toBe(0);
    const expiring = await Notification.find({ type: 'reservation_expiring' }).lean();
    expect(expiring).toHaveLength(1);
    expect(String(expiring[0].reservation_id)).toBe(soon.id);
  });

  it('el índice único impide un segundo aviso aunque se cree a la vez', async () => {
    const soon = await readyExpiringIn(2);
    await notifyExpiringSoon();
    const duplicate = await Notification.create({
      user_id: user._id,
      type: 'reservation_expiring',
      reservation_id: soon.id,
      book_title: 'x',
      store_name: 'y',
    }).catch((err) => err);
    expect(duplicate.code).toBe(11000);
  });
});

describe('API', () => {
  it('exige sesión y rol de usuario', async () => {
    expect((await request(app).get('/api/notifications')).status).toBe(401);
    expect((await list(adminCookie)).status).toBe(403);
    expect((await request(app).get('/api/notifications/unreadCount')).status).toBe(401);
  });

  it('lista de la más reciente a la más antigua, con límite y contador', async () => {
    const first = await reserve();
    const second = await reserve();
    await post(`reservations/${first.id}/ready`);
    await post(`reservations/${second.id}/ready`);

    const { body } = await list(cookie, '?limit=1');
    expect(body.items).toHaveLength(1);
    expect(body.items[0].reservation_id).toBe(second.id);
    expect(body).toMatchObject({ total: 2, limit: 1, unread_count: 2 });

    const count = await request(app).get('/api/notifications/unreadCount').set('Cookie', cookie);
    expect(count.body).toEqual({ unread_count: 2 });
  });

  it('marca una como leída, solo si es propia, y todas a la vez', async () => {
    const first = await reserve();
    const second = await reserve();
    await post(`reservations/${first.id}/ready`);
    await post(`reservations/${second.id}/ready`);
    const { body } = await list();
    const [newest] = body.items;

    const other = sessionCookieFor(await createUser());
    expect((await post(`notifications/${newest.id}/read`, other)).status).toBe(404);
    expect((await post(`notifications/${newest.id}/read`, cookie)).status).toBe(204);
    expect((await post(`notifications/${newest.id}/read`, cookie)).status).toBe(204);
    expect((await list()).body.unread_count).toBe(1);

    expect((await post('notifications/readAll', cookie)).status).toBe(204);
    const after = await list();
    expect(after.body.unread_count).toBe(0);
    expect(after.body.items.every((n) => n.read)).toBe(true);
  });

  it('400 con un id no válido', async () => {
    expect((await post('notifications/no-es-un-id/read', cookie)).status).toBe(400);
  });
});

describe('cuenta', () => {
  it('la descarga de datos incluye las notificaciones y el borrado las elimina', async () => {
    const r = await reserve();
    await post(`reservations/${r.id}/ready`);

    const exported = await request(app).get('/api/account/export').set('Cookie', cookie);
    expect(exported.body.notifications).toEqual([
      expect.objectContaining({
        type: 'reservation_ready',
        book_title: r.book.title,
        store_name: r.store.name,
        read: false,
      }),
    ]);

    const deleted = await request(app)
      .delete('/api/account')
      .set('Cookie', cookie)
      .send({ password: DEFAULT_PASSWORD });
    expect(deleted.status).toBe(204);
    expect(await Notification.countDocuments({ user_id: user._id })).toBe(0);
  });
});
