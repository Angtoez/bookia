// Ampliación del catálogo de demostración: 500 libros, 24 por género (20 en cocina). Como en
// demoCatalog.js, los ISBN son de ediciones reales en español con portada en Open Library y la
// editorial es la de esa edición (null si Open Library no la da con fiabilidad); el año es el de la
// obra original (0 = anterior a 1450 o sin año fiable). Los datos están repartidos en
// demoCatalogExtra1.js a demoCatalogExtra5.js; va aparte para no mover los índices del reparto de
// los otros catálogos.
import { CATALOG_EXTRA_1 } from './demoCatalogExtra1.js';
import { CATALOG_EXTRA_2 } from './demoCatalogExtra2.js';
import { CATALOG_EXTRA_3 } from './demoCatalogExtra3.js';
import { CATALOG_EXTRA_4 } from './demoCatalogExtra4.js';
import { CATALOG_EXTRA_5 } from './demoCatalogExtra5.js';

const CATALOG = {
  ...CATALOG_EXTRA_1,
  ...CATALOG_EXTRA_2,
  ...CATALOG_EXTRA_3,
  ...CATALOG_EXTRA_4,
  ...CATALOG_EXTRA_5,
};

export const EXTRA_BOOKS = Object.entries(CATALOG)
  .flatMap(([genre, rows]) => rows.map((row) => [genre, ...row]))
  .map(([genre, title, author, publisher, year, pesos, isbn]) => ({
    title,
    author,
    genre,
    isbn,
    price_cents: pesos * 100,
    publisher: publisher ?? undefined,
    // El modelo no admite años anteriores a 1450.
    publication_year: year >= 1450 ? year : null,
  }));

const COMIC_GENRES = new Set(['comic-y-novela-grafica', 'manga']);

// Índices de DEMO_STORES: 0 Diamante, 1 Guadalupana, 2 La Vid Verdadera, 3 Keirodan.
// Cada libro va a dos tiendas; los cómics y mangas, siempre a Keirodan (la que hace de tienda de cómic) y a
// otra. Uno de cada ocho queda agotado en la segunda tienda y uno de cada seis tiene precio propio.
export const EXTRA_STORE_BOOKS = EXTRA_BOOKS.flatMap((book, index) => {
  const comic = COMIC_GENRES.has(book.genre);
  const first = comic ? 3 : index % 3;
  const second = comic ? index % 3 : (first + 1 + (index % 3)) % 4;
  const storePrice = index % 6 === 0 ? book.price_cents - 2000 : null;
  return [
    [first, book.isbn, 1 + (index % 5), storePrice],
    [second, book.isbn, index % 8 === 0 ? 0 : 1 + (index % 4), null],
  ];
});
