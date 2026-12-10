// Código de recogida de las reservas (feature 003).
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { Reservation } from '../../src/models/Reservation.js';
import { ensurePickupCodes, isPickupCodeConflict } from '../../src/services/pickupCodeService.js';
import { PICKUP_CODE_PATTERN } from '../../src/utils/pickupCode.js';
import { clearDb, startDb, stopDb } from '../helpers/db.js';
import {
  createBook,
  createStore,
  createStoreBook,
  createUser,
  sessionCookieFor,
} from '../helpers/factories.js';

const app = createApp();
let user;
let cookie;

async function reserveNew(as = cookie) {
  const book = await createBook();
  const store = await createStore();
  await createStoreBook({ book_id: book._id, store_id: store._id, stock: 2 });
  return request(app)
    .post('/api/reservations')
    .set('Cookie', as)
    .send({ book_id: String(book._id), store_id: String(store._id) });
}

/** Reserva como las de antes de la feature 003: sin pickup_code. */
async function insertLegacyReservation() {
  const book = await createBook();
  const store = await createStore();
  const { insertedId } = await Reservation.collection.insertOne({
    user_id: user._id,
    book_id: book._id,
    store_id: store._id,
    book_title: book.title,
    store_name: store.name,
    store_address: store.address,
    price_cents: 1000,
    status: 'picked_up',
    is_active: false,
    created_at: new Date(),
    updated_at: new Date(),
  });
  return insertedId;
}

beforeAll(startDb);
afterAll(stopDb);
beforeEach(async () => {
  await clearDb();
  user = await createUser();
  cookie = sessionCookieFor(user);
});

describe('código de recogida', () => {
  it('se asigna al crear la reserva y es distinto en cada una', async () => {
    const first = await reserveNew();
    const second = await reserveNew();
    expect(first.status).toBe(201);
    expect(first.body.pickup_code).toMatch(PICKUP_CODE_PATTERN);
    expect(second.body.pickup_code).toMatch(PICKUP_CODE_PATTERN);
    expect(second.body.pickup_code).not.toBe(first.body.pickup_code);
  });

  it('sale en Mis reservas y en la descarga de datos', async () => {
    const created = await reserveNew();
    const mine = await request(app).get('/api/reservations/mine').set('Cookie', cookie);
    expect(mine.body.items[0].pickup_code).toBe(created.body.pickup_code);

    const exported = await request(app).get('/api/account/export').set('Cookie', cookie);
    expect(exported.status).toBe(200);
    expect(exported.body.reservations[0].pickup_code).toBe(created.body.pickup_code);
  });

  it('el índice único rechaza un código repetido', async () => {
    const created = await reserveNew();
    const legacyId = await insertLegacyReservation();
    const error = await Reservation.updateOne(
      { _id: legacyId },
      { $set: { pickup_code: created.body.pickup_code } },
    ).catch((err) => err);
    expect(isPickupCodeConflict(error)).toBe(true);
  });

  it('ensurePickupCodes da código a las reservas antiguas y es idempotente', async () => {
    const first = await insertLegacyReservation();
    const second = await insertLegacyReservation();
    const created = await reserveNew();

    expect(await ensurePickupCodes()).toBe(2);
    const legacy = await Promise.all([first, second].map((id) => Reservation.findById(id).lean()));
    for (const reservation of legacy) expect(reservation.pickup_code).toMatch(PICKUP_CODE_PATTERN);
    expect(legacy[0].pickup_code).not.toBe(legacy[1].pickup_code);

    expect(await ensurePickupCodes()).toBe(0);
    const untouched = await Reservation.findById(created.body.id).lean();
    expect(untouched.pickup_code).toBe(created.body.pickup_code);
  });
});
