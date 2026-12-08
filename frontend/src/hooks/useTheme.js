// Modo de color (claro u oscuro). El claro es el predeterminado. La elección se guarda solo en el
// navegador (localStorage), no en la cuenta, y se aplica con la clase `dark` de <html>, que
// redefine los colores en index.css. public/theme-init.js la pone antes de pintar al cargar.
import { useSyncExternalStore } from 'react';

/** Clave de localStorage; public/theme-init.js usa la misma. */
export const THEME_KEY = 'bookia-theme';

const listeners = new Set();

function isDark() {
  return document.documentElement.classList.contains('dark');
}

function subscribe(onChange) {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

/** Cambia el modo, lo guarda en el navegador y avisa a los componentes que lo usan. */
export function setTheme(theme) {
  document.documentElement.classList.toggle('dark', theme === 'dark');
  try {
    if (theme === 'dark') localStorage.setItem(THEME_KEY, 'dark');
    else localStorage.removeItem(THEME_KEY);
  } catch {
    // Sin localStorage el modo vale hasta recargar la página.
  }
  listeners.forEach((onChange) => onChange());
}

/** Devuelve `'light'` o `'dark'`. */
export function useTheme() {
  const dark = useSyncExternalStore(subscribe, isDark, () => false);
  return dark ? 'dark' : 'light';
}
