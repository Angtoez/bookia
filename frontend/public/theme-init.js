// Aplica el modo oscuro guardado antes de pintar la página, para que no se vea un destello del
// modo claro al cargar. Es un archivo aparte (y no un <script> en línea) porque la política de
// seguridad de contenidos solo admite scripts del propio sitio. La clave y los valores son los
// de src/hooks/useTheme.js.
try {
  if (localStorage.getItem('bookia-theme') === 'dark') {
    document.documentElement.classList.add('dark');
  }
} catch {
  // Sin acceso a localStorage (modo privado estricto): se queda el modo claro.
}
