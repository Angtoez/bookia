// Código de recogida de las reservas (feature 003), con las mismas reglas que la API
// (backend/src/utils/pickupCode.js): si cambian allí, hay que cambiarlas aquí.

// Sin 0, 1, I, L ni O, que se confunden al leerlos o dictarlos.
export const PICKUP_CODE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

const GROUP = 4;
const BODY_PATTERN = new RegExp(`^[${PICKUP_CODE_ALPHABET}]{${GROUP * 2}}$`);

/**
 * Pasa a `BK-XXXX-XXXX` lo que se escribe o se lee del QR: admite minúsculas, espacios y
 * guiones en cualquier sitio. Devuelve null si no es un código válido.
 */
export function normalizePickupCode(value) {
  if (typeof value !== 'string') return null;
  const compact = value.toUpperCase().replace(/[\s-]/g, '');
  if (!compact.startsWith('BK')) return null;
  const body = compact.slice(2);
  return BODY_PATTERN.test(body) ? `BK-${body.slice(0, GROUP)}-${body.slice(GROUP)}` : null;
}
