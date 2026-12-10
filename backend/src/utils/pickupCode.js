// Código de recogida de las reservas (feature 003, research R1 y R5).
// frontend/src/utils/pickupCode.js repite estas reglas: si cambian aquí, hay que cambiarlas allí.
import { randomInt } from 'node:crypto';

// Sin 0, 1, I, L ni O, que se confunden al leerlos o dictarlos.
export const PICKUP_CODE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const GROUP = 4;
const CHAR = `[${PICKUP_CODE_ALPHABET}]`;
export const PICKUP_CODE_PATTERN = new RegExp(`^BK-${CHAR}{${GROUP}}-${CHAR}{${GROUP}}$`);
const BODY_PATTERN = new RegExp(`^${CHAR}{${GROUP * 2}}$`);

const format = (body) => `BK-${body.slice(0, GROUP)}-${body.slice(GROUP)}`;

/** Código nuevo, con un generador criptográficamente seguro. */
export function generatePickupCode() {
  let body = '';
  for (let i = 0; i < GROUP * 2; i += 1) {
    body += PICKUP_CODE_ALPHABET[randomInt(PICKUP_CODE_ALPHABET.length)];
  }
  return format(body);
}

/**
 * Pasa a `BK-XXXX-XXXX` lo que escribe o lee la tienda: admite minúsculas, espacios y guiones
 * en cualquier sitio. Devuelve null si no es un código válido.
 */
export function normalizePickupCode(value) {
  if (typeof value !== 'string') return null;
  const compact = value.toUpperCase().replace(/[\s-]/g, '');
  if (!compact.startsWith('BK')) return null;
  const body = compact.slice(2);
  return BODY_PATTERN.test(body) ? format(body) : null;
}
