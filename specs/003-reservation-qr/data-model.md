# Data Model: QR de recogida de reservas

Solo se describen los cambios sobre el modelo de la feature 001 (`specs/001-book-catalog-stores/data-model.md`).

## Reservation (`reservations`)

| Campo | Tipo | Reglas |
|-------|------|--------|
| `pickup_code` | `String` | Nuevo. `BK-XXXX-XXXX` con el alfabeto `23456789ABCDEFGHJKMNPQRSTUVWXYZ` ([R1](./research.md#r1-formato-y-generación-del-código)). `default: generatePickupCode`. Se valida con `PICKUP_CODE_PATTERN`. No cambia nunca. |

**Índice nuevo**: `{ pickup_code: 1 }`, `unique`, con `partialFilterExpression: { pickup_code: { $type: 'string' } }` ([R2](./research.md#r2-unicidad)). Sirve también para la búsqueda por código.

**Reservas existentes**: `ensurePickupCodes()` les asigna un código al arrancar el servidor ([R3](./research.md#r3-códigos-para-las-reservas-existentes)). Después, todas las reservas tienen código.

**Cuenta borrada (feature 002)**: el código se conserva en las reservas cerradas anonimizadas. Por sí solo no identifica a nadie.

## Exportación de datos (feature 002)

Cada elemento de `reservations` añade `pickup_code`.

## Sin cambios

`User`, `Book`, `Store`, `StoreBook`, `Favorite` y `AuditLog`. Las transiciones de estado y su auditoría siguen como en la 001.
