// Días del calendario (AAAA-MM-DD, como los da <input type="date">) en la hora local del navegador.
// La auditoría guarda instantes en UTC: «el 8 de diciembre» va de su medianoche local a la del
// día siguiente, sea cual sea la zona horaria de quien consulta.

const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Date de la medianoche local de `day` más `addDays`, o null si `day` no es un día válido. */
function localMidnight(day, addDays = 0) {
  const match = DAY.exec(day ?? '');
  if (!match) return null;
  const [year, month, date] = match.slice(1).map(Number);
  const result = new Date(year, month - 1, date + addDays);
  // new Date corrige días imposibles (31 de febrero → 3 de marzo): se rechazan.
  const roundTrip = new Date(year, month - 1, date);
  if (roundTrip.getMonth() !== month - 1 || roundTrip.getDate() !== date) return null;
  return result;
}

/** El día si es una fecha válida AAAA-MM-DD; si no, cadena vacía. */
export function readDay(value) {
  return localMidnight(value) ? value : '';
}

/**
 * Intervalo [from, to) en ISO 8601 para la API: desde el inicio de `fromDay` hasta el final de
 * `toDay` (ambos incluidos). Un día vacío deja ese extremo abierto.
 */
export function dayRangeToIso(fromDay, toDay) {
  const from = localMidnight(fromDay);
  const to = localMidnight(toDay, 1);
  return { from: from?.toISOString(), to: to?.toISOString() };
}
