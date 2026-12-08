import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { AuditLog } from '../../src/models/AuditLog.js';
import { Store } from '../../src/models/Store.js';
import { clearDb, startDb, stopDb } from '../helpers/db.js';
import { createAdmin, createUser, sessionCookieFor } from '../helpers/factories.js';

const app = createApp();
let admin;
let adminCookie;

const list = (query = '', as = adminCookie) =>
  request(app).get(`/api/auditLogs${query}`).set('Cookie', as);

function createLog(overrides) {
  return AuditLog.create({
    user_id: admin._id,
    action: 'create',
    entity_type: 'book',
    entity_id: new mongoose.Types.ObjectId(),
    entity_label: 'Libro',
    ...overrides,
  });
}

beforeAll(startDb);
afterAll(stopDb);
beforeEach(async () => {
  await clearDb();
  admin = await createAdmin({ name: 'Ana Admin' });
  adminCookie = sessionCookieFor(admin);
});

describe('GET /api/auditLogs', () => {
  it('ordena de la más reciente a la más antigua y filtra por entity_type', async () => {
    const old = await createLog({ entity_label: 'Antiguo', created_at: new Date('2026-01-01') });
    const store = await createLog({ entity_type: 'store', entity_label: 'Tienda' });
    const recent = await createLog({ entity_label: 'Reciente', after: { title: 'Reciente' } });

    const res = await list();
    expect(res.status).toBe(200);
    expect(res.body.items.map((i) => i.id)).toEqual([
      String(recent._id),
      String(store._id),
      String(old._id),
    ]);
    expect(res.body.items[0]).toEqual({
      id: String(recent._id),
      user: { id: String(admin._id), name: 'Ana Admin' },
      user_deleted: false,
      action: 'create',
      entity_type: 'book',
      entity_id: String(recent.entity_id),
      entity_label: 'Reciente',
      before: null,
      after: { title: 'Reciente' },
      created_at: expect.any(String),
    });

    const books = await list('?entity_type=book');
    expect(books.body.total).toBe(2);
    expect(books.body.items.every((i) => i.entity_type === 'book')).toBe(true);
  });

  it('user es null si la acción es del sistema', async () => {
    await createLog({ user_id: null, action: 'status_change', entity_type: 'reservation' });
    expect((await list()).body.items[0].user).toBeNull();
  });

  it('rechaza un entity_type que no existe', async () => {
    const res = await list('?entity_type=genre');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('pagina los resultados', async () => {
    for (let i = 0; i < 3; i += 1) await createLog({});
    const res = await list('?limit=2&page=2');
    expect(res.body).toMatchObject({ page: 2, limit: 2, total: 3, total_pages: 2 });
    expect(res.body.items).toHaveLength(1);
  });

  describe('filtro por establecimiento', () => {
    let current;
    let gone;
    let logs;

    beforeEach(async () => {
      current = await Store.create({
        name: 'Librería Actual',
        address: 'Calle 1',
        opening_hours: 'L–S 9:00–18:00',
      });
      gone = new mongoose.Types.ObjectId();
      const sb = (storeId) => ({ _id: new mongoose.Types.ObjectId(), store_id: storeId, stock: 1 });
      logs = {
        storeCreated: await createLog({
          entity_type: 'store',
          entity_id: current._id,
          after: { name: 'Librería Actual' },
        }),
        bookAdded: await createLog({ entity_type: 'store_book', after: sb(current._id) }),
        bookRemoved: await createLog({
          action: 'delete',
          entity_type: 'store_book',
          before: sb(current._id),
        }),
        goneStore: await createLog({ action: 'delete', entity_type: 'store', entity_id: gone }),
        goneBook: await createLog({
          action: 'delete',
          entity_type: 'store_book',
          before: sb(gone),
        }),
        book: await createLog({}),
      };
    });

    const ids = (res) => res.body.items.map((i) => i.id).sort();
    const idsOf = (...names) => names.map((n) => String(logs[n]._id)).sort();

    it('devuelve el establecimiento y su inventario', async () => {
      const res = await list(`?store=${current._id}`);
      expect(res.status).toBe(200);
      expect(ids(res)).toEqual(idsOf('storeCreated', 'bookAdded', 'bookRemoved'));
    });

    it('con store=deleted, solo los establecimientos que ya no existen', async () => {
      const res = await list('?store=deleted');
      expect(ids(res)).toEqual(idsOf('goneStore', 'goneBook'));
    });

    it('se combina con entity_type', async () => {
      const res = await list(`?store=${current._id}&entity_type=store_book`);
      expect(ids(res)).toEqual(idsOf('bookAdded', 'bookRemoved'));
    });

    it('rechaza un establecimiento que no es un id ni «deleted»', async () => {
      const res = await list('?store=todas');
      expect(res.status).toBe(400);
    });
  });

  describe('filtro por fechas', () => {
    beforeEach(async () => {
      await createLog({ entity_label: 'Día 7', created_at: new Date('2026-12-07T20:00:00Z') });
      await createLog({ entity_label: 'Día 8', created_at: new Date('2026-12-08T10:00:00Z') });
      await createLog({ entity_label: 'Día 9', created_at: new Date('2026-12-09T10:00:00Z') });
    });

    const labels = (res) => res.body.items.map((i) => i.entity_label);

    it('from incluye ese instante y to lo excluye', async () => {
      expect(labels(await list('?from=2026-12-08T00:00:00Z'))).toEqual(['Día 9', 'Día 8']);
      expect(labels(await list('?to=2026-12-08T10:00:00Z'))).toEqual(['Día 7']);
      expect(labels(await list('?from=2026-12-08T00:00:00Z&to=2026-12-09T00:00:00Z'))).toEqual([
        'Día 8',
      ]);
    });

    it('acepta el desfase horario de quien consulta', async () => {
      // Medianoche del 8 en México (UTC-6) son las 06:00 UTC: el del día 7 a las 20:00 UTC queda
      // fuera y el del 8 a las 10:00 UTC, dentro.
      expect(
        labels(await list('?from=2026-12-08T00:00:00-06:00&to=2026-12-09T00:00:00-06:00')),
      ).toEqual(['Día 8']);
    });

    it('rechaza fechas no válidas o un intervalo al revés', async () => {
      expect((await list('?from=ayer')).status).toBe(400);
      const res = await list('?from=2026-12-09T00:00:00Z&to=2026-12-08T00:00:00Z');
      expect(res.status).toBe(400);
      expect(res.body.error.details[0]).toMatchObject({ field: 'to' });
    });
  });

  it('solo para administradores', async () => {
    const user = await createUser();
    expect((await list('', sessionCookieFor(user))).status).toBe(403);
    expect((await request(app).get('/api/auditLogs')).status).toBe(401);
  });
});

describe('inmutabilidad (FR-028)', () => {
  it('no hay rutas de escritura', async () => {
    const log = await createLog({});
    const url = `/api/auditLogs/${log._id}`;
    for (const method of ['put', 'patch', 'delete']) {
      const res = await request(app)[method](url).set('Cookie', adminCookie).send({});
      expect(res.status).toBe(404);
    }
    expect(await AuditLog.countDocuments()).toBe(1);
  });

  it('el modelo rechaza modificar o borrar entradas', async () => {
    const log = await createLog({});
    await expect(
      AuditLog.updateOne({ _id: log._id }, { entity_label: 'Cambiado' }),
    ).rejects.toThrow('audit_logs es inmutable');
    await expect(AuditLog.deleteOne({ _id: log._id })).rejects.toThrow('audit_logs es inmutable');
    expect((await AuditLog.findById(log._id).lean()).entity_label).toBe('Libro');
    // Pasar la opción a mano en otra operación tampoco sirve: solo la acepta updateMany.
    await expect(
      AuditLog.deleteMany({ _id: log._id }, { bookiaAnonymizeAccount: false }),
    ).rejects.toThrow('audit_logs es inmutable');
  });

  it('anonymizeAccount solo quita el nombre y el correo de las entradas de la cuenta (feature 002)', async () => {
    const userId = new mongoose.Types.ObjectId();
    const about = await createLog({
      user_id: userId,
      entity_type: 'user',
      entity_id: userId,
      action: 'role_change',
      entity_label: 'Ana',
      before: { name: 'Ana', email: 'ana@example.com', role: 'user' },
      after: { name: 'Ana', role: 'admin' },
    });
    const other = await createLog({ entity_label: 'Libro de otro' });
    await AuditLog.anonymizeAccount(userId);
    const fresh = await AuditLog.findById(about._id).lean();
    expect(fresh).toMatchObject({
      action: 'role_change',
      entity_label: 'Cuenta eliminada',
      before: { role: 'user' },
      after: { role: 'admin' },
    });
    expect(fresh.user_id).toEqual(userId);
    expect(fresh.before).not.toHaveProperty('name');
    expect(fresh.before).not.toHaveProperty('email');
    expect((await AuditLog.findById(other._id).lean()).entity_label).toBe('Libro de otro');
  });
});
