// QR dibujado como SVG (feature 003, research R7). Negro sobre blanco en los dos modos, para que
// cualquier lector lo lea; los colores van en atributos del SVG, no en `style`.
import { useMemo } from 'react';
import qrcode from 'qrcode-generator';

// Margen en blanco alrededor, en módulos: el mínimo que piden los lectores.
const QUIET_ZONE = 4;

/** Matriz del QR como un único `path`, uniendo los módulos oscuros seguidos de cada fila. */
function buildQr(value) {
  // 0: la versión más pequeña en la que cabe; M: corrección de errores media.
  const qr = qrcode(0, 'M');
  qr.addData(value);
  qr.make();
  const count = qr.getModuleCount();
  let path = '';
  for (let row = 0; row < count; row += 1) {
    let col = 0;
    while (col < count) {
      if (!qr.isDark(row, col)) {
        col += 1;
        continue;
      }
      const start = col;
      while (col < count && qr.isDark(row, col)) col += 1;
      path += `M${start + QUIET_ZONE} ${row + QUIET_ZONE}h${col - start}v1h${start - col}z`;
    }
  }
  return { size: count + QUIET_ZONE * 2, path };
}

/**
 * @param {{value: string, label: string, className?: string}} props
 *   `label` es el texto alternativo que lee el lector de pantalla.
 */
export function QrCode({ value, label, className = '' }) {
  const { size, path } = useMemo(() => buildQr(value), [value]);
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${size} ${size}`}
      shapeRendering="crispEdges"
      className={className}
    >
      <rect width={size} height={size} fill="#fff" />
      <path d={path} fill="#000" />
    </svg>
  );
}
