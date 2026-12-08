// Interruptor del modo oscuro en la cabecera, para cualquier persona, con o sin sesión. Es un
// botón con role="switch": el lector de pantalla anuncia «Modo oscuro, activado/desactivado».
// La perilla está a la izquierda (sol) en modo claro y a la derecha (luna) en modo oscuro.
import { setTheme, useTheme } from '../hooks/useTheme.js';

const SUN =
  'M12 4V2m0 20v-2m8-8h2M2 12h2m13.66-5.66 1.41-1.41M4.93 19.07l1.41-1.41m0-11.32L4.93 4.93m14.14 14.14-1.41-1.41M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0z';
const MOON = 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z';

function Icon({ d }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-3.5 fill-none stroke-current"
      strokeWidth="2.25"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={d} />
    </svg>
  );
}

export function ThemeToggle() {
  const dark = useTheme() === 'dark';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label="Modo oscuro"
      title={dark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
      onClick={() => setTheme(dark ? 'light' : 'dark')}
      className="shrink-0 rounded-full p-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
    >
      <span className="flex h-7 w-12 items-center rounded-full bg-primary-900/60 p-0.5 ring-1 ring-white/30 transition-colors">
        <span
          className={`grid size-6 place-items-center rounded-full bg-white text-primary-800 shadow transition-transform motion-reduce:transition-none ${
            dark ? 'translate-x-5' : 'translate-x-0'
          }`}
        >
          <Icon d={dark ? MOON : SUN} />
        </span>
      </span>
    </button>
  );
}
